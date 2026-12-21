/** English copy. A second language is a sibling file typed as `Locale`. */
export const en = {
	app: {
		/** The product name, as a screen shows it. */
		name: 'ripe-proof',
	},
	/** The capture journey: one photo of one device. */
	capture: {
		intro: {
			message: 'Take one photo of the device. The camera needs your permission first.',
			start: 'Start',
		},
		cameraPermission: {
			checking: 'Checking the camera permission…',
			blocked: 'The camera is blocked. Allow the camera in the browser settings, then check again.',
			recheck: 'Check again',
			satisfied: 'The camera is allowed.',
			continue: 'Continue',
		},
		photo: {
			opening: 'Opening the camera…',
			previewFailed: 'The camera did not open.',
			retry: 'Try again',
			take: 'Take photo',
			taking: 'Saving the photo…',
			failed: 'The photo was not saved. Try again.',
		},
		confirm: {
			message: 'Photo {{id}} is saved.',
			checking: 'The server checks the photo…',
			refused: 'The server did not accept the photo. Take it again.',
			checkFailed: 'The check did not answer.',
			retake: 'Retake',
			done: 'Done',
		},
		result: {
			saved: 'The photo is saved. Its id is {{id}}.',
		},
	},
	/** The troubleshoot journey: a few checks, an update and a summary. */
	troubleshoot: {
		triage: {
			message: 'What is wrong with the device?',
			symptoms: {
				battery: 'The battery drains fast',
				connectivity: 'It does not connect',
				storage: 'It is out of space',
				unsure: 'I am not sure',
			},
		},
		battery: {
			question: 'Does the battery drain fast?',
			yes: 'Yes',
			no: 'No',
			advice: 'Close the apps that run in the background and lower the screen brightness.',
			healthy: 'The battery looks healthy.',
			continue: 'Continue',
		},
		connectivity: {
			checking: 'Checking the connection…',
			online: 'The device is online.',
			offline: 'The device is offline.',
			failed: 'The check did not finish.',
			retry: 'Try again',
			continue: 'Continue',
		},
		storage: {
			message: 'Free some space on the device.',
			cleanup: 'Clean up',
			continue: 'Continue',
			freed: 'Freed {{gb}} GB.',
		},
		update: {
			message: 'Install the latest software.',
			install: 'Install',
			skip: 'Skip',
			installing: 'Installing the update…',
			failed: 'The update was not installed. Try again.',
		},
		summary: {
			symptom: 'Symptom: {{symptom}}',
			symptomNotChecked: 'Symptom: not chosen',
			batteryFast: 'Battery: drains fast',
			batteryNormal: 'Battery: normal',
			batteryNotChecked: 'Battery: not checked',
			connectivityOnline: 'Connection: online',
			connectivityOffline: 'Connection: offline',
			connectivityNotChecked: 'Connection: not checked',
			storageFreed: 'Storage: freed {{gb}} GB',
			storageNotChecked: 'Storage: not checked',
			updateInstalled: 'Update: installed',
			updateNotInstalled: 'Update: not installed',
			rerun: 'Run again',
			done: 'Done',
		},
	},
	/** The cleanup journey, run inside the storage step of the troubleshoot journey. */
	cleanup: {
		select: {
			message: 'Choose what to clean.',
			targets: {
				cache: 'Cache',
				downloads: 'Downloads',
				logs: 'Logs',
			},
			clean: 'Clean',
		},
		cleaning: {
			message: 'Cleaning…',
			failed: 'The cleanup failed.',
			back: 'Back',
		},
		summary: {
			freed: 'Freed {{gb}} GB.',
			done: 'Done',
		},
	},
	/** The pages of the devices: the list, one device, and the dialog that renames it. */
	devices: {
		list: {
			loading: 'Loading your devices…',
			failed: 'Your devices did not load.',
			retry: 'Try again',
			empty: 'You have no devices yet.',
			search: 'Search devices',
			noMatch: 'No device matches.',
		},
		device: {
			loading: 'Loading the device…',
			rename: 'Rename',
			back: 'All devices',
			nameTaken: 'Another device has this name.',
			renameFailed: 'The rename did not go through.',
		},
		rename: {
			title: 'Rename the device',
			name: 'Name',
			save: 'Save',
			cancel: 'Cancel',
		},
	},
	/** The header of a journey: where the run is, and the two ways out of a step. */
	progress: {
		back: 'Back',
		cancel: 'Cancel',
		stepOf: 'Step {{current}} of {{total}}',
	},
};
