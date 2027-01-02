import { cleanup } from "@testing-library/react";
import { config } from "react-transition-group";
import { afterEach } from "vitest";

// A pending transition timer can fire after jsdom is gone and fail the run.
config.disabled = true;

// Explicit registration keeps component tests isolated without global test APIs.
afterEach(cleanup);
