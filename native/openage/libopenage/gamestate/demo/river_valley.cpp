// Copyright 2026-2026 the openage authors. See copying.md for legal info.

#include <memory>

#include "coord/tile.h"
#include "pathfinding/cost_field.h"
#include "pathfinding/definitions.h"
#include "pathfinding/integration_field.h"
#include "testing/testing.h"
#include "time/time.h"

namespace openage::gamestate::tests {

// A river splits the village (1,2) from the camp (7,2).
// The only possible crossing is two rows south of both locations.
void river_valley() {
	constexpr size_t side = 9;
	auto terrain = std::make_shared<path::CostField>(side);
	for (size_t row = 0; row < side; ++row) {
		terrain->set_cost(4, row, path::COST_IMPASSABLE, time::TIME_ZERO);
	}

	auto distance = [&](const coord::tile_delta &from, const coord::tile_delta &to) {
		path::IntegrationField field{side};
		field.integrate_cost(terrain, to);
		return field.get_cell(from).cost;
	};
	const coord::tile_delta village{1, 2};
	const coord::tile_delta camp{7, 2};
	TESTEQUALS(distance(village, camp), path::INTEGRATED_COST_UNREACHABLE);

	// Build the bridge, then check both the medic's trip and the escort home.
	terrain->set_cost(4, 4, path::COST_MIN, time::TIME_ZERO);
	TESTEQUALS(distance(village, camp), 10);
	TESTEQUALS(distance(camp, village), 10);

	// A proposed building at the bridgehead must not cut off the return.
	terrain->set_cost(5, 4, path::COST_IMPASSABLE, time::TIME_ZERO);
	TESTEQUALS(distance(camp, village), path::INTEGRATED_COST_UNREACHABLE);
	terrain->set_cost(5, 4, path::COST_MIN, time::TIME_ZERO);
	TESTEQUALS(distance(camp, village), 10);
}

} // namespace openage::gamestate::tests
