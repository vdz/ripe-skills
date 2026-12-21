import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { DeviceRow } from '@/components/DeviceRow';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchDevices, searchChanged } from '@/store/devices/devices.actions';
import { selectDevicesScreen, selectDevicesSearch, selectFilteredDeviceIds } from '@/store/devices/devices.selectors';
import { DEVICES_SCREEN } from '@/store/devices/types';
import { DevicesPageList, DevicesPageSearch, DevicesPageWrapper } from './DevicesPage.styled';

/** The page at `/devices`: the devices of the user, with a search field.
 *  The devices listener fetches the list when the address comes; this component shows the screen that the store names. */
export function DevicesPage() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const screen = useAppSelector(selectDevicesScreen);
	const search = useAppSelector(selectDevicesSearch);
	const ids = useAppSelector(selectFilteredDeviceIds);

	// ═══ RETURN ═══
	if (screen === DEVICES_SCREEN.loading) return <Message data-testid="devices-page-loading">{text.devices.list.loading}</Message>;
	if (screen === DEVICES_SCREEN.empty) return <Message data-testid="devices-page-empty">{text.devices.list.empty}</Message>;
	if (screen === DEVICES_SCREEN.failed) {
		return (
			<DevicesPageWrapper data-testid="devices-page-failed">
				<Message data-testid="devices-page-failed-message">{text.devices.list.failed}</Message>
				<Button type="button" data-testid="devices-page-retry" onClick={() => dispatch(fetchDevices())}>
					{text.devices.list.retry}
				</Button>
			</DevicesPageWrapper>
		);
	}
	return (
		<DevicesPageWrapper data-testid="devices-page">
			<DevicesPageSearch
				type="search"
				data-testid="devices-page-search"
				aria-label={text.devices.list.search}
				placeholder={text.devices.list.search}
				value={search}
				onChange={(event) => dispatch(searchChanged({ text: event.target.value }))}
			/>
			{screen === DEVICES_SCREEN.noMatch && <Message data-testid="devices-page-no-match">{text.devices.list.noMatch}</Message>}
			<DevicesPageList data-testid="devices-page-list">
				{ids.map((id) => (
					<DeviceRow key={id} id={id} />
				))}
			</DevicesPageList>
		</DevicesPageWrapper>
	);
}
