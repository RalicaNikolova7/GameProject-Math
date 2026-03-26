/**
 * fsm.js - Finite State Machine (Reusable Class)
 * A generic FSM that drives AI behavior for zombies (and can be reused for anything).
 *
 * Usage:
 *   const fsm = new FSM(statesConfig, transitionsConfig, 'INITIAL_STATE');
 *   fsm.transition('some_input');
 *   fsm.update(deltaTime, context);
 */

class FSM {
  /**
   * @param {Object} states        - Map of stateName -> { onEnter, onExit, onUpdate }
   * @param {Object} transitions   - Map of stateName -> { input -> nextStateName }
   * @param {string} initialState  - The starting state key
   */
  constructor(states, transitions, initialState) {
    this.states = states;
    this.transitions = transitions;
    this.currentState = initialState;
    this.previousState = null;
    this.stateTime = 0; // how long we've been in the current state (ms)

    // Fire onEnter for the initial state if defined
    if (this.states[this.currentState] && this.states[this.currentState].onEnter) {
      this.states[this.currentState].onEnter(null, null);
    }
  }

  /**
   * Attempt a transition given an input token.
   * @param {string} input   - The transition trigger (e.g. 'PLANT_FOUND', 'HIT', 'DIED')
   * @param {*}      context - Optional context object forwarded to enter/exit callbacks
   * @returns {boolean} true if the transition happened, false if no valid transition exists
   */
  transition(input, context = null) {
    const stateTransitions = this.transitions[this.currentState];
    if (!stateTransitions) return false;

    const nextStateName = stateTransitions[input];
    if (!nextStateName) return false;

    // Exit current state
    const currentStateDef = this.states[this.currentState];
    if (currentStateDef && currentStateDef.onExit) {
      currentStateDef.onExit(nextStateName, context);
    }

    this.previousState = this.currentState;
    this.currentState  = nextStateName;
    this.stateTime     = 0;

    // Enter next state
    const nextStateDef = this.states[this.currentState];
    if (nextStateDef && nextStateDef.onEnter) {
      nextStateDef.onEnter(this.previousState, context);
    }

    return true;
  }

  /**
   * Per-frame update – calls the current state's onUpdate callback.
   * @param {number} deltaTime - Milliseconds since last frame
   * @param {*}      context   - Caller object (e.g. the Zombie instance)
   */
  update(deltaTime, context) {
    this.stateTime += deltaTime;

    const currentStateDef = this.states[this.currentState];
    if (currentStateDef && currentStateDef.onUpdate) {
      currentStateDef.onUpdate(deltaTime, context, this.stateTime);
    }
  }

  /**
   * Returns the name of the currently active state.
   * @returns {string}
   */
  getCurrentState() {
    return this.currentState;
  }

  /**
   * Returns how many milliseconds the FSM has been in the current state.
   * @returns {number}
   */
  getStateTime() {
    return this.stateTime;
  }

  /**
   * Force-jump to a state without going through transition logic.
   * Useful for universal transitions like ANY → DEAD.
   * @param {string} stateName - Target state key
   * @param {*}      context   - Forwarded to callbacks
   */
  forceState(stateName, context = null) {
    if (!this.states[stateName]) {
      console.warn(`FSM: Unknown state "${stateName}"`);
      return;
    }

    // Exit current
    const currentStateDef = this.states[this.currentState];
    if (currentStateDef && currentStateDef.onExit) {
      currentStateDef.onExit(stateName, context);
    }

    this.previousState = this.currentState;
    this.currentState  = stateName;
    this.stateTime     = 0;

    // Enter new
    const nextStateDef = this.states[this.currentState];
    if (nextStateDef && nextStateDef.onEnter) {
      nextStateDef.onEnter(this.previousState, context);
    }
  }

  /**
   * Check whether the FSM is currently in a given state.
   * @param {string} stateName
   * @returns {boolean}
   */
  is(stateName) {
    return this.currentState === stateName;
  }
}
