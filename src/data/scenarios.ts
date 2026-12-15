import { Scenario } from '../types';
import { SCENARIOS_Q1 } from './scenarios/q1';
import { SCENARIOS_Q2 } from './scenarios/q2';
import { SCENARIOS_Q3 } from './scenarios/q3';
import { SCENARIOS_Q4 } from './scenarios/q4';

export const SCENARIOS: Scenario[] = [
  ...SCENARIOS_Q1,
  ...SCENARIOS_Q2,
  ...SCENARIOS_Q3,
  ...SCENARIOS_Q4,
];
