import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { RenameDialog } from '@/components/RenameDialog';
import { useAppDispatch, useAppSelector } from '@/store';
import { selectSelectedDevice, selectSelectedRenameFailure } from '@/store/devices/devices.selectors';
import { RENAME_FAILURE } from '@/store/devices/types';
import { renameDialogRequested } from '@/store/ui/ui.actions';
import { DevicePageBack, DevicePageModel, DevicePageName, DevicePageWrapper } from './DevicePage.styled';

/** The page at `/devices/:deviceId`: one device, with a way to rename it.
 *  The devices listener stores the id of the address; this component reads the device of that id and never reads the address. */
export function DevicePage() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const device = useAppSelector(selectSelectedDevice);
	const failure = useAppSelector(selectSelectedRenameFailure);

	// ═══ RETURN ═══
	if (device === null) return <Message data-testid="device-page-missing">{text.devices.device.loading}</Message>;
	return (
		<DevicePageWrapper data-testid="device-page">
			<DevicePageName data-testid="device-page-name">{device.name}</DevicePageName>
			<DevicePageModel data-testid="device-page-model">{device.model}</DevicePageModel>
			{failure === RENAME_FAILURE.nameTaken && <Message data-testid="device-page-name-taken">{text.devices.device.nameTaken}</Message>}
			{failure === RENAME_FAILURE.failed && <Message data-testid="device-page-rename-failed">{text.devices.device.renameFailed}</Message>}
			<Button type="button" data-testid="device-page-rename" onClick={() => dispatch(renameDialogRequested({ deviceId: device.id }))}>
				{text.devices.device.rename}
			</Button>
			<DevicePageBack to="/devices" data-testid="device-page-back">
				{text.devices.device.back}
			</DevicePageBack>
			<RenameDialog />
		</DevicePageWrapper>
	);
}
