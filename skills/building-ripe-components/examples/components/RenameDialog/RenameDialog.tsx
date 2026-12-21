import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { useStartOnActivation } from '@/hooks/useStartOnActivation';
import { openModal } from '@/lib/modules/modal';
import { useAppDispatch, useAppSelector } from '@/store';
import { renameDialogClosed, renameDialogConfirmed, renameDraftChanged } from '@/store/ui/ui.actions';
import { selectRenameDialog } from '@/store/ui/ui.selectors';
import { RenameDialogActions, RenameDialogInput, RenameDialogWrapper } from './RenameDialog.styled';

/** The dialog that renames a device. The store holds whether it shows and the name that the user types.
 *  The ui listener fills the draft when the dialog opens, and decides what "Save" does. */
export function RenameDialog() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const dialog = useAppSelector(selectRenameDialog);
	const dialogRef = useStartOnActivation(openModal);

	// ═══ RETURN ═══
	if (!dialog.show) return null;
	return (
		<RenameDialogWrapper ref={dialogRef} data-testid="rename-dialog" aria-label={text.devices.rename.title} onCancel={() => dispatch(renameDialogClosed())}>
			<RenameDialogInput
				type="text"
				data-testid="rename-dialog-name"
				aria-label={text.devices.rename.name}
				value={dialog.draft}
				onChange={(event) => dispatch(renameDraftChanged({ text: event.target.value }))}
			/>
			<RenameDialogActions>
				<Button type="button" data-testid="rename-dialog-cancel" onClick={() => dispatch(renameDialogClosed())}>
					{text.devices.rename.cancel}
				</Button>
				<Button type="button" data-testid="rename-dialog-save" onClick={() => dispatch(renameDialogConfirmed())}>
					{text.devices.rename.save}
				</Button>
			</RenameDialogActions>
		</RenameDialogWrapper>
	);
}
