/** Shows a dialog as a modal: the page behind it takes no input, and Escape asks it to close.
 *  Returns the function that closes it. A component passes it to `useStartOnActivation`. */
export function openModal(dialog: HTMLDialogElement): () => void {
	dialog.showModal();
	return () => dialog.close();
}
