/**
 * pHash similarity bands (spec 4.2, 1.3 stage 4). 0 to 10 bits apart: "likely the same image"; 11 to 14:
 * "possibly the same". Starting values; the P1 calibration may change them only by contract patch, and never
 * after Wednesday 09:00. Never shown as "same" or as proof (FR-5.1).
 */
export const HAMMING_LIKELY = 10;
/** Upper bound of the "possibly the same image" band. */
export const HAMMING_POSSIBLE = 14;
