import type { LocalProperties } from '@/assets/styles/localProperties';
import { useAppSelector } from '@/store';
import { selectDevice, selectIsOnline, selectSeenOpacity } from '@/store/devices/devices.selectors';
import { DeviceRowDot, DeviceRowLink, DeviceRowModel, DeviceRowName, DeviceRowWrapper } from './DeviceRow.styled';
import type { DeviceRowProps } from './types';

/** One device of the list: its name, its model, and a dot that shows when the server saw it.
 *  A tap goes to the page of the device. The row reads its device from the store by id. */
export function DeviceRow({ id }: DeviceRowProps) {
	// ═══ SETUP ═══
	const device = useAppSelector((state) => selectDevice(state, id));
	const online = useAppSelector((state) => selectIsOnline(state, id));
	const seen = useAppSelector((state) => selectSeenOpacity(state, id));

	// ═══ RETURN ═══
	if (device === null) return null;
	return (
		<DeviceRowWrapper>
			<DeviceRowLink to={id} data-testid={`device-row-${id}`}>
				<DeviceRowDot data-testid={`device-row-${id}-dot`} data-online={online} style={{ '--_seen': seen } satisfies LocalProperties} />
				<DeviceRowName data-testid={`device-row-${id}-name`}>{device.name}</DeviceRowName>
				<DeviceRowModel data-testid={`device-row-${id}-model`}>{device.model}</DeviceRowModel>
			</DeviceRowLink>
		</DeviceRowWrapper>
	);
}
