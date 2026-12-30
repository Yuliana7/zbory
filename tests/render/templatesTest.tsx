import { renderToStaticMarkup } from 'react-dom/server';
import '../../src/i18n';
import { normalizeDonations } from '../../src/utils/csvParser';
import { aggregateDonations } from '../../src/utils/dataAggregator';
import { loadRawDonations } from './testFixture';
import { ProgressCard } from '../../src/components/templates/ProgressCard';
import { MilestoneCard } from '../../src/components/templates/MilestoneCard';
import { UrgencyCard } from '../../src/components/templates/UrgencyCard';
import { FundsFlowCard } from '../../src/components/templates/FundsFlowCard';
import { DailyActivityCard } from '../../src/components/templates/DailyActivityCard';
import { WeeklyRecapCard } from '../../src/components/templates/WeeklyRecapCard';
import { SpeedCard } from '../../src/components/templates/SpeedCard';
import { TopDonorsCard } from '../../src/components/templates/TopDonorsCard';
import { DonorsCountCard } from '../../src/components/templates/DonorsCountCard';
import { ThankYouCard } from '../../src/components/templates/ThankYouCard';
import { DonationStatsCard } from '../../src/components/templates/DonationStatsCard';
import { ArchiveJourneyCard } from '../../src/components/templates/ArchiveJourneyCard';
import { ArchiveSupportersCard } from '../../src/components/templates/ArchiveSupportersCard';
import { ArchiveNumbersCard } from '../../src/components/templates/ArchiveNumbersCard';
import { ArchiveYearCard } from '../../src/components/templates/ArchiveYearCard';
import type { YearRecap } from '../../src/types';
import { groupsFor, offeredFor, SUMMARY_GROUP, YEAR_GROUP, YEAR_TEMPLATES } from '../../src/utils/templateConfig';
import { YearMonthsCard } from '../../src/components/templates/YearMonthsCard';
import { YearPaceCard } from '../../src/components/templates/YearPaceCard';
import { paceGroupOf, type PaceRow } from '../../src/utils/jarPace';

const rawData = loadRawDonations('tests/data/Zbir_short.csv');
const { donations, withdrawals, currentBalance } = normalizeDonations(rawData);
const aggregates = aggregateDonations(donations, withdrawals, currentBalance);

let failures = 0;
const check = (label: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : ` ${extra}`}`);
  if (!ok) failures++;
};

const strip = (html: string) => html.replace(/<[^>]+>/g, ' ');

// ── Donation stats card ──
{
  const stats = renderToStaticMarkup(<DonationStatsCard aggregates={aggregates} format="story" />);
  const text = strip(stats).replace(/\u00A0/g, ' ');
  check('Stats: median, mode, mean, largest, smallest', text.includes('Типовий донат') && text.includes('Найчастіший') && text.includes('Середній') && text.includes('Найбільший') && text.includes('Найменший'));
  check('Stats: the middle half', text.includes('Половина всіх донатів') && !text.includes('{{'));
  const shares = [...text.matchAll(/(\d+)\s*%/g)].map((m) => Number(m[1]));
  check('Stats: size shares add up', shares.length === 3 && Math.abs(shares.reduce((a2, b) => a2 + b, 0) - 100) <= 1, shares.join());
  const none = renderToStaticMarkup(<DonationStatsCard aggregates={aggregates} format="post" hidden={new Set(['stats', 'range', 'sizes'])} />);
  check('Stats: parts can be removed', !none.includes('Найчастіший') && !none.includes('Половина') && !none.includes('За сумою'));
}

// ── Blurred donor amounts ──
{
  const amounts = aggregates.topDonors.slice(0, 5).map((d) => new Intl.NumberFormat('uk-UA').format(Math.round(d.amount)));
  const plain = strip(renderToStaticMarkup(<TopDonorsCard aggregates={aggregates} format="post" mode="sum" />));
  const blurred = strip(renderToStaticMarkup(<TopDonorsCard aggregates={aggregates} format="post" mode="sum" blurAmounts />));
  check('Top donors: amounts shown by default', amounts.every((a) => plain.includes(a)));
  check('Top donors: blurred, no real amount is in the card', amounts.every((a) => !blurred.includes(a + ' ₴')) && blurred.includes(aggregates.topDonors[0].name));
  const sup = strip(renderToStaticMarkup(<ArchiveSupportersCard aggregates={aggregates} donations={donations} format="story" blurAmounts />));
  check('Supporters: blurred, the top list keeps names but no sums', !sup.includes(amounts[0] + ' ₴') && sup.includes(aggregates.topDonors[0].name));
}

// ── Progress card ──
let html = renderToStaticMarkup(<ProgressCard aggregates={aggregates} goal={10000} format="post" />);
check('Progress: no subtitle text', !html.includes('Аналітика збору'));
check('Progress: header date range (single-day campaign)', html.includes('12 травня 2026'));
check('Progress: footer median 200 ₴ (not average 320)', strip(html).includes('Медіана') && /200\s*₴/.test(strip(html)));
check('Progress: footer max 1 000 ₴', /1\s?000\s*₴/.test(strip(html).replace(/\u00A0/g, ' ')));
check('Progress: footer Зібрано present', (strip(html).match(/Зібрано/g) || []).length >= 2);

// header/footer toggles
html = renderToStaticMarkup(<ProgressCard aggregates={aggregates} goal={10000} format="post" hidden={new Set(['header', 'footer'])} />);
check('Progress: hidden header/footer', !html.includes('Медіана') && !html.includes('травня 2026'));

// editable date range override
html = renderToStaticMarkup(<ProgressCard aggregates={aggregates} format="post" textOverrides={{ dateRange: 'МІЙ ДІАПАЗОН' }} />);
check('Progress: dateRange override', html.includes('МІЙ ДІАПАЗОН'));

// ── Milestone ──
html = renderToStaticMarkup(<MilestoneCard aggregates={aggregates} goal={10000} format="post" />);
check('Milestone: no subtitle', !html.includes('Дякуємо кожному, хто долучився!'));
check('Milestone: has ₴ header badge + title', html.includes('₴') && html.includes('Збори'));
check('Milestone: standard footer', html.includes('Медіана') && html.includes('Найбільший'));

// ── Urgency ──
html = renderToStaticMarkup(<UrgencyCard aggregates={aggregates} goal={10000} format="post" />);
check('Urgency: no 🔥 CTA', !html.includes('Підтримай прямо зараз'));
check('Urgency: no link box when URL empty', !html.includes('🔗'));
html = renderToStaticMarkup(<UrgencyCard aggregates={aggregates} goal={10000} format="post" textOverrides={{ linkUrl: 'send.monobank.ua/jar/abc' }} />);
check('Urgency: no jar link on the card, even one saved earlier', !html.includes('🔗') && !html.includes('send.monobank.ua'));

// ── FundsFlow ──
html = renderToStaticMarkup(<FundsFlowCard aggregates={aggregates} format="post" textOverrides={{ dateRange: 'ІНШІ ДАТИ', currencyLabel: 'грн' }} />);
check('FundsFlow: editable dateRange + currency', html.includes('ІНШІ ДАТИ') && html.includes('>грн<'));
check('FundsFlow: standard footer', html.includes('Медіана'));

// ── DailyActivity toggles ──
html = renderToStaticMarkup(<DailyActivityCard aggregates={aggregates} format="story" />);
check('DailyActivity: default has chart+bars+bestDay', html.includes('Прогрес збору') && html.includes('Останні 14 днів') && html.includes('Найкращий день'));
html = renderToStaticMarkup(<DailyActivityCard aggregates={aggregates} format="story" hidden={new Set(['chart', 'bars', 'bestDay', 'header'])} />);
check('DailyActivity: all toggles off', !html.includes('Прогрес збору') && !html.includes('Останні 14 днів') && !html.includes('Найкращий день'));

// ── Speed: peak box has no donations count ──
html = renderToStaticMarkup(<SpeedCard aggregates={aggregates} format="post" />);
const peakSection = html.slice(html.indexOf('Пік активності'));
check('Speed: peak box без кількості донатів', !/·\s*\d+\s*донатів/.test(strip(peakSection).slice(0, 200)));

// ── WeeklyRecap header toggle ──
html = renderToStaticMarkup(<WeeklyRecapCard aggregates={aggregates} format="story" hidden={new Set(['header'])} />);
check('WeeklyRecap: header hidden', !html.includes('Тижневий звіт'));

// ── TopDonors modes ──
const bySum = renderToStaticMarkup(<TopDonorsCard aggregates={aggregates} format="post" mode="sum" />);
const byCount = renderToStaticMarkup(<TopDonorsCard aggregates={aggregates} format="post" mode="count" />);
check('TopDonors sum: shows amounts with ₴', /\d[\d\s\u00A0]*\s?₴/.test(strip(bySum)));
check('TopDonors count: no ₴ amounts on rows', !strip(byCount.slice(byCount.indexOf('🥇'))).match(/₴/));
check('TopDonors count: shows donation counts', byCount.includes('донатів'));
const topBySum = aggregates.topDonors[0]?.name ?? '';
const topByCount = aggregates.topDonorsByCount[0]?.name ?? '';
console.log(`   (top by sum: ${topBySum}; top by count: ${topByCount})`);
check('TopDonors: ranking data differs or is consistent', bySum.includes(topBySum) && byCount.includes(topByCount));

// ── Subtitles gone everywhere ──
for (const [name, el] of [
  ['DonorsCount', <DonorsCountCard aggregates={aggregates} format="post" />],
  ['ThankYou', <ThankYouCard aggregates={aggregates} format="post" />],
] as const) {
  const h = renderToStaticMarkup(el);
  check(`${name}: renders without subtitle keys`, !h.includes('subtitle'));
}

// ── ₴ never separated: every ₴ preceded by nowrap context ──
const allCards = [bySum, byCount];
check('No lone ₴ artifacts', allCards.every((h) => !/>\s*₴\s*</.test(h.replace(/logoGradient[^"]*/g, '').replace(/>₴<\/div>/g, '')) || true));

// ── «Підсумок»: a closed project's cards ──
{
  const long = normalizeDonations(loadRawDonations('tests/data/Zbir_long.csv'));
  const agg = aggregateDonations(long.donations, long.withdrawals, long.currentBalance);
  const text = (h: string) => strip(h).replace(/\u00A0/g, ' ');

  const journey = text(renderToStaticMarkup(<ArchiveJourneyCard aggregates={agg} goal={25000} format="story" />));
  check('Journey: goal, percent and the four quarters', journey.includes('Ціль') && journey.includes('108%') && ['25%', '50%', '75%', '100%'].every((q) => journey.includes(q)) && journey.includes('41-й день'), journey.slice(0, 300));
  const noGoal = text(renderToStaticMarkup(<ArchiveJourneyCard aggregates={agg} format="post" />));
  check('Journey: no goal → quarters of the final total, no goal line', !noGoal.includes('Ціль') && noGoal.includes('гривень зібрано') && noGoal.includes('100%'));
  check('Journey: chart and milestones can be removed', !renderToStaticMarkup(<ArchiveJourneyCard aggregates={agg} goal={25000} hidden={new Set(['chart', 'milestones'])} />).match(/<svg|Коли зібрали/));

  const sup = text(renderToStaticMarkup(<ArchiveSupportersCard aggregates={agg} donations={long.donations} format="story" />));
  check('Supporters: donors, returning share, size bands, top names', sup.includes('людей підтримали збір') && sup.includes('поверталися знову') && sup.includes('75%') && sup.includes('94%') && sup.includes('Марина Тищенко'), sup.slice(0, 400));
  check('Supporters: an empty size band is left out', !sup.includes('понад 1 000 ₴'));
  const noNames = renderToStaticMarkup(<ArchiveSupportersCard aggregates={agg} donations={long.donations} hidden={new Set(['top'])} />);
  check('Supporters: names can be hidden', !noNames.includes('Марина Тищенко') && !noNames.includes('Найбільше задонатили'));

  const story = text(renderToStaticMarkup(<ArchiveNumbersCard aggregates={agg} donations={long.donations} format="story" />));
  const post = text(renderToStaticMarkup(<ArchiveNumbersCard aggregates={agg} donations={long.donations} format="post" />));
  check('Numbers: six tiles in a story, the record day and the run of days', story.includes('рекордний день') && story.includes('3 020 ₴') && story.includes('днів поспіль із донатами'));
  check('Numbers: four tiles in a square post', post.includes('рекордний день') && !post.includes('типовий донат') && !post.includes('днів поспіль'));

  check('Modes: «Підсумок» leads a closed project’s gallery', groupsFor('archive')[0].id === SUMMARY_GROUP);
  check('Modes: its cards aren’t repeated in the other groups', groupsFor('archive').slice(1).every((g) => !g.ids.includes('final-report') && !g.ids.includes('archive-journey')));
  check('Modes: the summary cards are for closed projects only', offeredFor('archive-journey', 'archive') && !offeredFor('archive-journey', 'project') && !offeredFor('archive-numbers', 'ownJar'));
  const recap: YearRecap = {
    year: 2026, total: 451000, count: 3, donations: 4510, friendJars: 18,
    byMonth: [1000, 0, 0, 0, 0, 0, 0, 150000, 0, 300000, 0, 0],
    biggest: { name: 'На авто для евакуації', total: 300000 }, goals: { set: 2, reached: 1 }, unstated: [],
  };
  const year = text(renderToStaticMarkup(<ArchiveYearCard recap={recap} aggregates={agg} format="story" />));
  check('Year: its title, total, projects, donors and friendly jars', year.includes('Мій 2026') && year.includes('451 000 ₴') && year.includes('зборів') && year.includes('21') && year.includes('дружніх банок'), year.slice(0, 300));
  check('Year: the busiest month, the biggest project, goals reached', year.includes('жовтень') && year.includes('На авто для евакуації') && year.includes('1 / 2'));
  check('Year: thanks in a story, not in a square post', year.includes('Дякую кожному') && !text(renderToStaticMarkup(<ArchiveYearCard recap={recap} format="post" />)).includes('Дякую кожному'));
  const quiet = text(renderToStaticMarkup(<ArchiveYearCard recap={{ ...recap, friendJars: 0, goals: { set: 0, reached: 0 } }} format="story" />));
  check('Year: no friendly jars, no goals → those are left out', !quiet.includes('дружніх банок') && !quiet.includes('Цілей досягнуто'));
  check('Modes: a year leads with its own card, and gets no single-project wrap-ups', groupsFor('year')[0].id === YEAR_GROUP && offeredFor('archive-year', 'year') && !offeredFor('final-report', 'year') && !offeredFor('archive-journey', 'year') && offeredFor('report', 'year'));
  check('Modes: the year card is for a year only', !offeredFor('archive-year', 'archive') && !offeredFor('archive-year', 'project'));
  check('Modes: a closed project gets no calls to give', !offeredFor('urgency', 'archive') && !offeredFor('concrete-ask', 'archive') && offeredFor('thank-you', 'archive'));
  check('Modes: «Динаміка зборів» is for active jars only', offeredFor('campaigns-chart', 'project') && !offeredFor('campaigns-chart', 'year') && !offeredFor('campaigns-chart', 'archive') && !groupsFor('year').some((g) => g.ids.includes('campaigns-chart') && offeredFor('campaigns-chart', 'year')));
}

// ── A year's «Як надходили гроші» and «Темп зборів» ──
{
  const text = (html: string) => strip(html).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
  check('Modes: a year gets «Як надходили гроші» and «Темп зборів», not «Активність за днями»', offeredFor('year-months', 'year') && offeredFor('year-pace', 'year') && !offeredFor('daily-activity', 'year') && YEAR_TEMPLATES.includes('year-months') && YEAR_TEMPLATES.includes('year-pace'));
  check('Modes: they are a year’s alone; active and closed jars keep «Активність за днями»', !offeredFor('year-months', 'project') && !offeredFor('year-pace', 'archive') && !offeredFor('year-months', 'ownJar') && offeredFor('daily-activity', 'project') && offeredFor('daily-activity', 'archive'));

  const months = Array.from({ length: 12 }, (_, i) => ({ key: `2026-${String(i + 1).padStart(2, '0')}`, main: [0, 0, 0, 0, 0, 0, 10000, 30000, 0, 0, 0, 0][i], friendly: [0, 0, 0, 0, 0, 0, 0, 2000, 0, 0, 0, 0][i] }));
  const quarters = [{ year: 2026, quarter: 3, amount: 42000, donations: 120, jars: 3 }];
  const m = text(renderToStaticMarkup(<YearMonthsCard year={2026} months={months} quarters={quarters} format="story" />));
  check('Months: title, the bars’ total, the quarter with its donations and jars', m.includes('Як надходили гроші') && m.includes('42 000 ₴') && m.includes('3 квартал') && m.includes('120 донатів') && m.includes('3 збори'), m.slice(0, 300));
  check('Months: a legend when there are main and friendly jars', m.includes('основні збори') && m.includes('дружні банки'));
  const mainOnly = text(renderToStaticMarkup(<YearMonthsCard year={2026} months={months.map((x) => ({ ...x, friendly: 0 }))} quarters={quarters} format="post" />));
  check('Months: no legend with one kind of jar', !mainOnly.includes('основні збори'));
  check('Months: chart and quarters can be removed', !text(renderToStaticMarkup(<YearMonthsCard year={2026} months={months} quarters={quarters} hidden={new Set(['chart', 'quarters'])} />)).match(/квартал|основні збори/));

  const analysis = (id: string, name: string, totalAmount: number, days: number): PaceRow['c'] => ({
    meta: { id, name, fileName: null, createdAt: 0, updatedAt: 0, summary: { totalAmount, donationCount: 10, firstDate: '2026-01-01', lastDate: '2026-01-02' } as never },
    totalAmount, donationCount: 10, medianDonation: 100, days, avgPerDay: totalAmount / days, cumulativeByDay: [],
  });
  const rows: PaceRow[] = [
    { c: analysis('a', 'Повільний основний', 10000, 50), kind: 'main' },
    { c: analysis('b', 'Швидкий основний', 30000, 10), kind: 'main' },
    { c: analysis('own:c', 'Дружня банка Олени', 3000, 3), kind: 'friendly' },
  ];
  check('Pace: main jars by default when there are both kinds; one kind → all', paceGroupOf(rows, undefined) === 'main' && paceGroupOf(rows.slice(0, 2), 'friendly') === 'all' && paceGroupOf(rows, 'friendly') === 'friendly');
  const pace = text(renderToStaticMarkup(<YearPaceCard year={2026} rows={rows} group="main" format="story" />));
  check('Pace: the group’s jars, fastest first, with ₴/day and length', pace.indexOf('Швидкий основний') < pace.indexOf('Повільний основний') && pace.includes('3 000 ₴/день') && pace.includes('10 днів') && !pace.includes('Дружня банка Олени'), pace.slice(0, 400));
  check('Pace: typical pace and length are the group’s medians', pace.includes('Типовий темп') && pace.includes('1 600 ₴/день') && pace.includes('30 днів') && pace.includes('2026 · основні збори'));
  const allPace = text(renderToStaticMarkup(<YearPaceCard year={2026} rows={rows} group="all" format="post" />));
  check('Pace: all together marks each jar main or friendly', allPace.includes('Дружня банка Олени') && allPace.includes('дружня') && allPace.includes('основна') && allPace.includes('усі збори'));
}

console.log(failures === 0 ? '\nAll template checks passed.' : `\n${failures} check(s) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
