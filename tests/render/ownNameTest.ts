import { getOwnNames, isOwnName, ownNameKey, ownNamesSet, rememberOwnName, setOwnNames } from '../../src/utils/ownName';
import { normalizeDonations, SELF_DONATION } from '../../src/utils/csvParser';
import { aggregateDonations } from '../../src/utils/dataAggregator';
import type { RawDonation } from '../../src/types';

let failures = 0;
const check = (label: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) failures++;
};

// made-up people only
const row = (info: string, amount: string, minute: number): RawDonation => ({
  date: `10.03.2026 12:${String(minute).padStart(2, '0')}`, category: 'За посиланням', amount, currency: 'UAH',
  additionalInfo: info, comment: '', balance: '0', balanceCurrency: 'UAH',
});
const rows = [row('Від: Олена Ковальчук', '100', 1), row('Від: Тарас Мельник', '200', 2), row('З чорної картки', '500', 3), row('Від: Ковальчук Олена', '300', 4), row('Від: Тарас Мельник', '50', 5)];

check('key: word order, case and spaces do not matter', ownNameKey('Ковальчук  Олена') === ownNameKey('олена ковальчук'));
check('key: apostrophes are one', ownNameKey("Мар’яна Дем'янчук") === ownNameKey('Марʼяна Демʼянчук'));
check('unset: nobody is the owner', !ownNamesSet() && !isOwnName('Олена Ковальчук'));

const before = aggregateDonations(normalizeDonations(rows).donations, [], 0);
check('unset: the owner by name is a donor (two spellings, two donors)', before.uniqueDonors === 3);

rememberOwnName('Ковальчук Олена');
check('Monobank fills it in while unset', getOwnNames().join() === 'Ковальчук Олена' && isOwnName('Олена Ковальчук'));
rememberOwnName('Хтось Інший');
check('Monobank never overwrites it', getOwnNames().join() === 'Ковальчук Олена');

const { donations } = normalizeDonations(rows);
check('the owner by name is «Власний внесок», in either order', donations[0].donor === SELF_DONATION && donations[3].donor === SELF_DONATION);
check('other donors stay', donations[1].donor === 'Тарас Мельник');
const after = aggregateDonations(donations, [], 0);
check('the amount and the donations are all still there', after.totalRaised === 1150 && after.donationCount === 5);
check('but the owner is not a donor', after.uniqueDonors === 1 && after.topDonors.every((d) => d.name !== SELF_DONATION));

setOwnNames(['  Олена   Ковальчук ', 'Олена К.', '', 'Олена Ковальчук']);
check('saving trims, drops empties and repeats', getOwnNames().join('|') === 'Олена Ковальчук|Олена К.');
check('a second spelling counts', isOwnName('Олена К.'));

setOwnNames([]);
check('cleared: nobody is the owner', !isOwnName('Олена Ковальчук') && ownNamesSet());
rememberOwnName('Ковальчук Олена');
check('cleared stays cleared: Monobank does not fill it in again', getOwnNames().length === 0);

console.log(failures === 0 ? '\nAll own-name checks passed.' : `\n${failures} check(s) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
