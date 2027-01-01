import heapq
import math
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.database.connection import get_db, get_traffic_status, parse_json_field
from app.services.ml_engine import log_prediction_record

router = APIRouter(tags=["routes"])


class RouteOptimizeRequest(BaseModel):
    origin_id: str
    destination_id: str
    save: bool = False


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def _build_graph(conn: Any) -> Tuple[Dict[str, Dict[str, Any]], Dict[str, List[Dict[str, Any]]]]:
    jnc_rows = conn.execute("SELECT * FROM junctions ORDER BY code").fetchall()
    road_rows = conn.execute("SELECT * FROM roads").fetchall()

    junctions: Dict[str, Dict[str, Any]] = {}
    for j in jnc_rows:
        junctions[j["id"]] = {
            "id": j["id"],
            "code": j["code"],
            "name": j["name"],
            "zone": j["zone"],
            "lat": float(j["latitude"]),
            "lng": float(j["longitude"]),
            "status": j["status"],
            "congestionScore": float(j["congestion_score"]),
            "avgWaitSec": float(j["avg_wait_sec"]),
        }

    adj: Dict[str, List[Dict[str, Any]]] = {jid: [] for jid in junctions}
    for r in road_rows:
        if str(r["road_status"]).lower() == "closed":
            continue
        src = r["source_junction_id"]
        dst = r["target_junction_id"]
        coords = parse_json_field(r["coordinates_json"], [])
        if src not in junctions or dst not in junctions:
            continue

        edge_base = {
            "road_id": r["id"],
            "code": r["code"],
            "name": r["name"],
            "length_km": max(0.2, float(r["length_km"])),
            "current_speed": max(5.0, float(r["current_speed"])),
            "speed_limit": max(20.0, float(r["speed_limit"])),
            "congestion_score": float(r["congestion_score"]),
            "travel_time_min": max(0.5, float(r["travel_time_min"])),
            "co2_kg_per_hr": float(r["co2_kg_per_hr"]),
        }

        adj[src].append(
            {
                **edge_base,
                "from": src,
                "to": dst,
                "coords": coords,
            }
        )
        if bool(r["bidirectional"]):
            adj[dst].append(
                {
                    **edge_base,
                    "from": dst,
                    "to": src,
                    "coords": list(reversed(coords)),
                }
            )

    return junctions, adj


def _run_shortest_path(
    junctions: Dict[str, Dict[str, Any]],
    adj: Dict[str, List[Dict[str, Any]]],
    origin_id: str,
    destination_id: str,
    mode: str,
    penalized_roads: Optional[set] = None,
) -> Optional[Tuple[List[str], List[Dict[str, Any]]]]:
    penalized_roads = penalized_roads or set()
    dest = junctions[destination_id]

    pq: List[Tuple[float, float, str, List[str], List[Dict[str, Any]]]] = [
        (0.0, 0.0, origin_id, [origin_id], [])
    ]
    best_g: Dict[str, float] = {origin_id: 0.0}

    while pq:
        f_score, g_score, node, path_nodes, path_edges = heapq.heappop(pq)
        if node == destination_id:
            return path_nodes, path_edges
        if g_score > best_g.get(node, float("inf")):
            continue

        for edge in adj.get(node, []):
            nxt = edge["to"]
            if nxt in path_nodes:
                continue

            penalty_mult = 2.6 if edge["road_id"] in penalized_roads else 1.0

            if mode == "dijkstra":
                # Pure weighted shortest-distance path (length_km)
                step_cost = edge["length_km"] * penalty_mult
                heuristic = 0.0
            elif mode == "astar":
                # A* congestion-aware travel time + junction delay heuristic
                cong_factor = 1.0 + (edge["congestion_score"] / 100.0) * 1.15
                jnc_wait_min = (junctions[nxt]["avgWaitSec"] / 60.0) * 0.45
                step_cost = (edge["travel_time_min"] * cong_factor + jnc_wait_min) * penalty_mult
                dist_to_dest = _haversine_km(
                    junctions[nxt]["lat"], junctions[nxt]["lng"], dest["lat"], dest["lng"]
                )
                heuristic = (dist_to_dest / 60.0) * 60.0  # optimistic minutes at 60 km/h
            else:
                # Baseline / direct mainline alternative preferring major ring/arterial links
                step_cost = edge["travel_time_min"] * penalty_mult
                heuristic = 0.0

            nxt_g = g_score + step_cost
            if nxt_g < best_g.get(nxt, float("inf")):
                best_g[nxt] = nxt_g
                heapq.heappush(
                    pq,
                    (
                        nxt_g + heuristic,
                        nxt_g,
                        nxt,
                        path_nodes + [nxt],
                        path_edges + [edge],
                    ),
                )

    return None


def _assemble_route_payload(
    route_id: str,
    algorithm: str,
    badge: str,
    route_color: str,
    path_nodes: List[str],
    path_edges: List[Dict[str, Any]],
    junctions: Dict[str, Dict[str, Any]],
    baseline_time_ref: Optional[float] = None,
) -> Dict[str, Any]:
    total_dist = sum(e["length_km"] for e in path_edges)
    # Time uses road travel time + 50% of intermediate junction wait
    road_minutes = sum((e["length_km"] / e["current_speed"]) * 60.0 for e in path_edges)
    jnc_wait_min = sum(junctions[nid]["avgWaitSec"] / 60.0 for nid in path_nodes[1:]) * 0.35
    est_time = round(road_minutes + jnc_wait_min, 1)

    weighted_cong = (
        sum(e["congestion_score"] * e["length_km"] for e in path_edges) / total_dist
        if total_dist > 0
        else 0.0
    )
    cong_score = round(weighted_cong, 1)
    co2_kg = round(total_dist * 0.192 * (1.0 + cong_score / 150.0), 2)
    fuel_liters = round(co2_kg * 0.43, 2)

    coords: List[List[float]] = []
    for idx, edge in enumerate(path_edges):
        seg = edge["coords"] or [
            [junctions[edge["from"]]["lat"], junctions[edge["from"]]["lng"]],
            [junctions[edge["to"]]["lat"], junctions[edge["to"]]["lng"]],
        ]
        if idx > 0 and coords and seg and coords[-1] == seg[0]:
            coords.extend(seg[1:])
        else:
            coords.extend(seg)

    road_codes = " → ".join(e["code"] for e in path_edges)
    node_names = " → ".join(junctions[n]["name"].split(" ")[0] for n in path_nodes)

    if algorithm == "A*":
        explanation = (
            f"A* congestion-aware heuristic selects {road_codes} ({len(path_edges)} segments) "
            f"to minimize delay & junction wait time."
        )
    elif algorithm == "Dijkstra":
        explanation = (
            f"Dijkstra shortest-distance graph search selects {road_codes} ({round(total_dist, 1)} km) "
            f"by minimizing cumulative road edge length."
        )
    else:
        explanation = (
            f"Alternative corridor via {road_codes} exposed to higher mainline traffic density."
        )

    return {
        "id": route_id,
        "originId": path_nodes[0],
        "destinationId": path_nodes[-1],
        "algorithm": algorithm,
        "algorithmLabel": (
            "A* Heuristic Route"
            if algorithm == "A*"
            else "Dijkstra Shortest Weighted"
            if algorithm == "Dijkstra"
            else "Alternative Corridor"
        ),
        "routeColor": route_color,
        "name": f"{algorithm} Path ({node_names})",
        "badge": badge,
        "distanceKm": round(total_dist, 2),
        "estimatedTimeMin": est_time,
        "baselineTimeMin": round(baseline_time_ref or est_time, 1),
        "congestionScore": cong_score,
        "trafficCondition": get_traffic_status(cong_score),
        "co2Kg": co2_kg,
        "fuelLiters": fuel_liters,
        "highlights": explanation,
        "pathRoadIds": [e["road_id"] for e in path_edges],
        "pathRoadCodes": [e["code"] for e in path_edges],
        "pathJunctionIds": path_nodes,
        "pathNodes": [
            {
                "id": nid,
                "code": junctions[nid]["code"],
                "name": junctions[nid]["name"],
            }
            for nid in path_nodes
        ],
        "coordinates": coords,
    }


@router.get("/routes/locations")
def get_route_locations() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM junctions ORDER BY code").fetchall()
    return [
        {
            "id": r["id"],
            "code": r["code"],
            "name": r["name"],
            "zone": r["zone"],
            "coords": [float(r["latitude"]), float(r["longitude"])],
            "status": r["status"],
            "congestionScore": round(float(r["congestion_score"]), 1),
        }
        for r in rows
    ]


@router.get("/routes/optimize")
def optimize_routes_get(
    origin_id: str = Query(...),
    destination_id: str = Query(...),
    save: bool = Query(default=False),
) -> Dict[str, Any]:
    return _optimize_routes_impl(origin_id, destination_id, save)


@router.post("/routes/optimize")
def optimize_routes_post(payload: RouteOptimizeRequest) -> Dict[str, Any]:
    return _optimize_routes_impl(payload.origin_id, payload.destination_id, payload.save)


def _optimize_routes_impl(origin_id: str, destination_id: str, save: bool = False) -> Dict[str, Any]:
    started = time.perf_counter()
    if origin_id == destination_id:
        raise HTTPException(status_code=400, detail="Origin and destination must be different junctions")

    with get_db() as conn:
        junctions, adj = _build_graph(conn)
        if origin_id not in junctions:
            raise HTTPException(status_code=404, detail=f"Unknown origin junction: {origin_id}")
        if destination_id not in junctions:
            raise HTTPException(status_code=404, detail=f"Unknown destination junction: {destination_id}")

        astar_res = _run_shortest_path(junctions, adj, origin_id, destination_id, mode="astar")
        dijkstra_res = _run_shortest_path(junctions, adj, origin_id, destination_id, mode="dijkstra")

        if not astar_res and not dijkstra_res:
            raise HTTPException(status_code=404, detail="No navigable path found between selected junctions")

        astar_nodes, astar_edges = astar_res or dijkstra_res
        dijk_nodes, dijk_edges = dijkstra_res or astar_res

        # Find a 3rd alternative corridor by penalizing the shared middle road of A* and Dijkstra
        penalize = set()
        if len(astar_edges) > 1:
            penalize.add(astar_edges[len(astar_edges) // 2]["road_id"])
        elif astar_edges:
            penalize.add(astar_edges[0]["road_id"])
        alt_res = _run_shortest_path(
            junctions, adj, origin_id, destination_id, mode="baseline", penalized_roads=penalize
        )

        # Compute raw times first so baselineTimeMin reflects slowest candidate
        raw_candidates: List[Tuple[str, str, str, List[str], List[Dict[str, Any]]]] = [
            ("A*", "A* Recommended", "#22D3EE", astar_nodes, astar_edges),
            ("Dijkstra", "Dijkstra Recommended", "#A855F7", dijk_nodes, dijk_edges),
        ]
        if alt_res and [e["road_id"] for e in alt_res[1]] not in (
            [e["road_id"] for e in astar_edges],
            [e["road_id"] for e in dijk_edges],
        ):
            raw_candidates.append(("Baseline", "Alternative", "#E5A93C", alt_res[0], alt_res[1]))

        built_routes = [
            _assemble_route_payload(
                route_id=f"rt-{algo.lower().replace('*', 'star')}-{origin_id}-{destination_id}",
                algorithm=algo,
                badge=badge,
                route_color=color,
                path_nodes=p_nodes,
                path_edges=p_edges,
                junctions=junctions,
            )
            for algo, badge, color, p_nodes, p_edges in raw_candidates
        ]

        max_time = max(r["estimatedTimeMin"] for r in built_routes)
        for r in built_routes:
            r["baselineTimeMin"] = max_time

        if save and built_routes:
            import json

            now = datetime.now(timezone.utc).isoformat()
            top = built_routes[0]
            conn.execute(
                """
                INSERT INTO routes (
                    id, origin_junction_id, destination_junction_id, algorithm, route_name,
                    path_junction_ids_json, path_road_ids_json, distance_km, estimated_time_min,
                    congestion_score, co2_kg, explanation, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"rec-{uuid.uuid4().hex[:10]}",
                    origin_id,
                    destination_id,
                    top["algorithm"],
                    top["name"],
                    json.dumps(top["pathJunctionIds"]),
                    json.dumps(top["pathRoadIds"]),
                    top["distanceKm"],
                    top["estimatedTimeMin"],
                    top["congestionScore"],
                    top["co2Kg"],
                    top["highlights"],
                    now,
                ),
            )
            conn.commit()

        log_prediction_record(
            conn,
            endpoint_type="route_optimization",
            request_payload={"origin_id": origin_id, "destination_id": destination_id},
            response_payload={
                "routesReturned": len(built_routes),
                "algorithms": [r["algorithm"] for r in built_routes],
            },
            started_at=started,
        )

    return {
        "origin": junctions[origin_id],
        "destination": junctions[destination_id],
        "graphStats": {
            "junctionCount": len(junctions),
            "activeRoadEdges": sum(len(v) for v in adj.values()),
        },
        "routes": built_routes,
    }


@router.get("/routes")
def get_saved_routes() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM routes ORDER BY created_at DESC").fetchall()
    return [
        {
            "id": r["id"],
            "originJunctionId": r["origin_junction_id"],
            "destinationJunctionId": r["destination_junction_id"],
            "algorithm": r["algorithm"],
            "routeName": r["route_name"],
            "pathJunctionIds": parse_json_field(r["path_junction_ids_json"], []),
            "pathRoadIds": parse_json_field(r["path_road_ids_json"], []),
            "distanceKm": round(float(r["distance_km"]), 2),
            "estimatedTimeMin": round(float(r["estimated_time_min"]), 1),
            "congestionScore": round(float(r["congestion_score"]), 1),
            "co2Kg": round(float(r["co2_kg"]), 2),
            "explanation": r["explanation"],
            "createdAt": str(r["created_at"]),
        }
        for r in rows
    ]
