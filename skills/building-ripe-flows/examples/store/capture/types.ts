/** The id this journey is declared under in `flows.reducer.ts`. */
export const CAPTURE_FLOW_ID = 'capture';

/** The steps of the journey, as declared in `flows.reducer.ts`. */
export const STEP = {
	intro: 'intro',
	cameraPermission: 'cameraPermission',
	photo: 'photo',
	confirm: 'confirm',
} as const;

/** Where the camera preview of the photo step stands. */
export type PreviewStatus = 'opening' | 'open' | 'failed';
