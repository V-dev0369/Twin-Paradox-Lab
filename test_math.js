/**
 * test_math.js
 * Automated Physics & Mathematical Validation Suite for Twin Paradox Lab
 * Tests all requirements from PART 9 of the engineering specification.
 */

const TwinMath = require('./script.js');

let totalTests = 0;
let passedTests = 0;

function assert(description, condition, actual, expected) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${description}`);
  } else {
    console.error(`  [FAIL] ${description}`);
    console.error(`         Expected: ${expected}`);
    console.error(`         Actual:   ${actual}`);
  }
}

function approxEqual(a, b, epsilon = 1e-4) {
  return Math.abs(a - b) < epsilon;
}

console.log("===============================================================");
console.log("TWIN PARADOX LAB — PHYSICS & MATHEMATICAL VALIDATION SUITE");
console.log("===============================================================\n");

// TEST CASE 1: beta = 0, T = 10 years
console.log("TEST CASE 1: Stationary Observer (beta = 0, T = 10 years)");
{
  const beta = 0;
  const T = 10;
  const earthTime = T;
  const travelerTime = TwinMath.travelerTime(T, beta);
  const diff = TwinMath.ageDifference(T, beta);
  const gamma = TwinMath.gamma(beta);
  const dist = TwinMath.maxDistance(T, beta);

  assert("Earth time equals 10.0 years", earthTime === 10, earthTime, 10);
  assert("Traveler proper time equals 10.0 years", travelerTime === 10, travelerTime, 10);
  assert("Age difference equals 0.0 years", diff === 0, diff, 0);
  assert("Lorentz factor gamma equals 1.0", gamma === 1, gamma, 1);
  assert("Turnaround distance equals 0.0 light-years", dist === 0, dist, 0);
}

// TEST CASE SPEC (Requirement 5): beta = 0.40, distance = 4 light-years
console.log("\nTEST CASE SPEC (Requirement 5): Benchmark (beta = 0.40, distance = 4 ly)");
{
  const beta = 0.40;
  const dist = 4.0;
  const T = TwinMath.totalTimeFromDistance(dist, beta);
  const travelerTime = TwinMath.travelerTime(T, beta);
  const diff = TwinMath.ageDifference(T, beta);
  const turnEvent = TwinMath.turnaroundEvent(T, beta);
  const reunionEv = TwinMath.reunionEvent(T);

  assert("Earth-frame journey time = 20 years", approxEqual(T, 20), T, 20);
  assert("Traveler proper time is approx 18.33 years", approxEqual(travelerTime, 18.33, 0.01), travelerTime.toFixed(2), "18.33");
  assert("Age difference is approx 1.67 years", approxEqual(diff, 1.67, 0.01), diff.toFixed(2), "1.67");
  assert("Turnaround event t = 10 years", approxEqual(turnEvent.t, 10), turnEvent.t, 10);
  assert("Turnaround event x = 4 light-years", approxEqual(turnEvent.x, 4), turnEvent.x, 4);
  assert("Reunion event t = 20 years", approxEqual(reunionEv.t, 20), reunionEv.t, 20);
  assert("Reunion event x = 0 light-years", approxEqual(reunionEv.x, 0), reunionEv.x, 0);
}

// TEST CASE 2: beta = 0.6, T = 10 years
console.log("\nTEST CASE 2: Classical Relativistic Benchmark (beta = 0.6, T = 10 years)");
{
  const beta = 0.6;
  const T = 10;
  const earthTime = T;
  const travelerTime = TwinMath.travelerTime(T, beta);
  const diff = TwinMath.ageDifference(T, beta);
  const gamma = TwinMath.gamma(beta);
  const dist = TwinMath.maxDistance(T, beta);

  assert("Earth time equals 10.0 years", earthTime === 10, earthTime, 10);
  assert("Traveler proper time equals 8.0 years", approxEqual(travelerTime, 8), travelerTime, 8);
  assert("Age difference equals 2.0 years", approxEqual(diff, 2), diff, 2);
  assert("Lorentz factor gamma equals 1.25", approxEqual(gamma, 1.25), gamma, 1.25);
  assert("Turnaround distance equals 3.0 light-years", approxEqual(dist, 3), dist, 3);
}

// TEST CASE 3: beta = 0.8, T = 10 years
console.log("\nTEST CASE 3: High Relativistic Benchmark (beta = 0.8, T = 10 years)");
{
  const beta = 0.8;
  const T = 10;
  const earthTime = T;
  const travelerTime = TwinMath.travelerTime(T, beta);
  const diff = TwinMath.ageDifference(T, beta);
  const gamma = TwinMath.gamma(beta);
  const dist = TwinMath.maxDistance(T, beta);

  assert("Earth time equals 10.0 years", earthTime === 10, earthTime, 10);
  assert("Traveler proper time equals 6.0 years", approxEqual(travelerTime, 6), travelerTime, 6);
  assert("Age difference equals 4.0 years", approxEqual(diff, 4), diff, 4);
  assert("Lorentz factor gamma is approx 1.6667 (5/3)", approxEqual(gamma, 5 / 3), gamma, "1.6667");
  assert("Turnaround distance equals 4.0 light-years", approxEqual(dist, 4), dist, 4);
}

// TEST CASE 4: beta = 0.99, T = 10 years
console.log("\nTEST CASE 4: Ultra-Relativistic Limit (beta = 0.99, T = 10 years)");
{
  const beta = 0.99;
  const T = 10;
  const earthTime = T;
  const travelerTime = TwinMath.travelerTime(T, beta);
  const diff = TwinMath.ageDifference(T, beta);
  const gamma = TwinMath.gamma(beta);
  const dist = TwinMath.maxDistance(T, beta);

  assert("All outputs remain finite (no NaN / Infinity)", Number.isFinite(travelerTime) && Number.isFinite(gamma), { travelerTime, gamma }, "Finite numbers");
  assert("Traveler proper time is less than Earth time", travelerTime < earthTime, travelerTime, `< ${earthTime}`);
  assert("Lorentz factor gamma is approx 7.0888", approxEqual(gamma, 7.0888, 1e-3), gamma, "~7.0888");
  assert("Traveler proper time is approx 1.4107 years", approxEqual(travelerTime, 1.4107, 1e-3), travelerTime, "~1.4107");
  assert("Age difference is approx 8.5893 years", approxEqual(diff, 8.5893, 1e-3), diff, "~8.5893");
  assert("Turnaround distance equals 4.95 light-years", approxEqual(dist, 4.95), dist, 4.95);
}

// TEST CASE 5: beta = 0, T = 0 years
console.log("\nTEST CASE 5: Zero Boundary Condition (beta = 0, T = 0 years)");
{
  const beta = 0;
  const T = 0;
  const earthTime = T;
  const travelerTime = TwinMath.travelerTime(T, beta);
  const diff = TwinMath.ageDifference(T, beta);
  const gamma = TwinMath.gamma(beta);
  const dist = TwinMath.maxDistance(T, beta);

  assert("Earth time equals 0", earthTime === 0, earthTime, 0);
  assert("Traveler proper time equals 0", travelerTime === 0, travelerTime, 0);
  assert("Age difference equals 0", diff === 0, diff, 0);
  assert("Lorentz factor gamma equals 1.0", gamma === 1, gamma, 1);
  assert("Turnaround distance equals 0", dist === 0, dist, 0);
  assert("No NaN values generated", !Number.isNaN(travelerTime) && !Number.isNaN(diff) && !Number.isNaN(gamma), "Clean numbers", "No NaN");
}

// ADDITIONAL VALIDATION: Input Validation Functions
console.log("\nINPUT VALIDATION TESTS:");
{
  assert("Beta 0.6 is valid", TwinMath.validateBeta("0.6").ok === true, true, true);
  assert("Beta 0.0 is valid", TwinMath.validateBeta("0").ok === true, true, true);
  assert("Beta 0.99 is valid", TwinMath.validateBeta("0.99").ok === true, true, true);
  assert("Beta 1.0 is rejected (cannot reach c)", TwinMath.validateBeta("1.0").ok === false, false, false);
  assert("Beta -0.1 is rejected", TwinMath.validateBeta("-0.1").ok === false, false, false);
  assert("Beta 'abc' is rejected", TwinMath.validateBeta("abc").ok === false, false, false);

  assert("Time 10 is valid", TwinMath.validateTime("10").ok === true, true, true);
  assert("Time 1 is valid", TwinMath.validateTime("1").ok === true, true, true);
  assert("Time 100 is valid", TwinMath.validateTime("100").ok === true, true, true);
  assert("Time 0 is rejected (below MIN_TIME 1)", TwinMath.validateTime("0").ok === false, false, false);
  assert("Time 101 is rejected (above MAX_TIME 100)", TwinMath.validateTime("101").ok === false, false, false);
}

// LORENTZ & SIMULTANEITY TESTS (Phases 7, 8 & 17)
console.log("\nLORENTZ TRANSFORMATION & SIMULTANEITY TESTS:");
{
  const beta = 0.60;
  const T = 10;
  const D = 3;
  const tTurn = 5;
  const outSim = TwinMath.simultaneousEarthTimeOutbound(tTurn, D, beta);
  const retSim = TwinMath.simultaneousEarthTimeReturn(tTurn, D, beta);
  const lorOut = TwinMath.lorentzOutbound(tTurn, D, beta);
  const lorRet = TwinMath.lorentzReturn(tTurn, D, beta);

  assert("Outbound simultaneity at Earth for turnaround (5, 3) is 3.20 y", approxEqual(outSim, 3.2), outSim, 3.2);
  assert("Return simultaneity at Earth for turnaround (5, 3) is 6.80 y", approxEqual(retSim, 6.8), retSim, 6.8);
  assert("Lorentz outbound t' at turnaround (5, 3) is 4.00 y", approxEqual(lorOut.tPrime, 4.0), lorOut.tPrime, 4.0);
  assert("Lorentz outbound x' at turnaround (5, 3) is 0.00 ly", approxEqual(lorOut.xPrime, 0.0), lorOut.xPrime, 0.0);
  assert("Lorentz return t'' at turnaround (5, 3) is 8.50 y", approxEqual(lorRet.tDoublePrime, 8.5), lorRet.tDoublePrime, 8.5);
  assert("Zero velocity totalTimeFromDistance(4, 0) returns 0 safely", TwinMath.totalTimeFromDistance(4, 0) === 0, TwinMath.totalTimeFromDistance(4, 0), 0);
  assert("Zero velocity maxDistance(10, 0) returns 0 safely", TwinMath.maxDistance(10, 0) === 0, TwinMath.maxDistance(10, 0), 0);
}

console.log("\n===============================================================");
console.log(`TEST SUMMARY: ${passedTests} of ${totalTests} checks passed (${Math.round((passedTests / totalTests) * 100)}%).`);
if (passedTests === totalTests) {
  console.log("STATUS: ALL MANDATORY PHYSICS TEST CASES PASSED SUCCESSFULLY!");
} else {
  console.error("STATUS: SOME TESTS FAILED.");
  process.exit(1);
}
console.log("===============================================================\n");
