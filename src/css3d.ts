import type { Axis } from './cube'

/**
 * The CSS rotation matching the simulator's rotate(). CSS has y pointing down,
 * which reverses rotations about x and z but not about y.
 */
export const cssRotation = (axis: Axis, quarters: number) => ({
  fn: `rotate${axis.toUpperCase()}`,
  degrees: (axis === 'y' ? 1 : -1) * quarters * 90,
})
