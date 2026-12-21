/** The themes of the app. The class `theme-<name>` on the App root turns one on. */
export const THEMES = {
	light: 'light',
	dark: 'dark',
} as const;

export type ThemeName = (typeof THEMES)[keyof typeof THEMES];

/** The dialog that asks for the new name of one device. */
export interface RenameDeviceDialog {
	show: boolean;
	/** The device that the dialog renames, or null while the dialog is closed. */
	deviceId: string | null;
	/** The name as the user typed it so far. */
	draft: string;
}

export interface UiState {
	/** The theme in force. */
	theme: ThemeName;
	/** One declared entry for each dialog that blocks the app. */
	dialogs: {
		renameDevice: RenameDeviceDialog;
	};
	/** The notice on the screen, or null. */
	notice: Notice | null;
	/** How long a notice stays on the screen, in ms. */
	noticeMs: number;
}

/** The short messages that the app shows and that hide by themselves. */
export const NOTICES = {
	/** The device of the open dialog left the list. */
	deviceRemoved: 'deviceRemoved',
} as const;

export type NoticeKind = (typeof NOTICES)[keyof typeof NOTICES];

export interface Notice {
	kind: NoticeKind;
	/** The time at which the notice hides, in ms. */
	hideAt: number;
}

export interface ThemePayload {
	theme: ThemeName;
}

export interface RenameDialogRequestedPayload {
	deviceId: string;
}

export interface RenameDialogOpenedPayload {
	deviceId: string;
	/** The name that the dialog shows first: the name of the device now. */
	draft: string;
}

export interface RenameDraftChangedPayload {
	text: string;
}
