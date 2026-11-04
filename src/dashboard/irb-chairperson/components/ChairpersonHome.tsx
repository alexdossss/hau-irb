import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { dashboardRolePaths } from '@/lib/dashboardRoles'

function ChairpersonHome() {
  return (
    <div className="mx-auto max-w-[1400px] py-6">
      <div className="mb-4">
        <h1 className="text-[28px] font-bold leading-9 tracking-tight text-slate-900">Chairperson dashboard</h1>
        <p className="mt-1 text-[11px] text-slate-500">
          Protocols that need your action, reviewer workload, and the Full Board meeting.
        </p>
      </div>

      <section aria-label="Dashboard summary" className="grid grid-cols-4 gap-3">
        <article className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-slate-500">Awaiting classification</p>
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-orange-50 text-orange-700">
              <Icon noobserver icon="mdi:layers-outline" className="text-xs" />
            </span>
          </div>
          <p className="mt-1 text-xl font-bold leading-6">1</p>
          <p className="mt-1 text-[9px] text-orange-700">Also open to the Secretariat</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-slate-500">Awaiting reviewer assignment</p>
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-orange-50 text-orange-700">
              <Icon noobserver icon="mdi:account-multiple-outline" className="text-xs" />
            </span>
          </div>
          <p className="mt-1 text-xl font-bold leading-6">1</p>
          <p className="mt-1 text-[9px] text-orange-700">Expedited</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-slate-500">Awaiting your decision</p>
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-red-50 text-red-700">
              <Icon noobserver icon="mdi:scale-balance" className="text-xs" />
            </span>
          </div>
          <p className="mt-1 text-xl font-bold leading-6">1</p>
          <p className="mt-1 text-[9px] text-red-600">Overdue by 1 day</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-slate-500">Full Board today</p>
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-violet-50 text-violet-700">
              <Icon noobserver icon="mdi:calendar-blank-outline" className="text-xs" />
            </span>
          </div>
          <p className="mt-1 text-xl font-bold leading-6">2 items</p>
          <p className="mt-1 text-[9px] text-violet-700">1:00 PM, monthly meeting</p>
        </article>
      </section>

      <div className="mt-4 grid grid-cols-[minmax(0,1.9fr)_minmax(240px,1fr)] items-start gap-4">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-200 px-4 py-3 text-[12px] font-bold text-slate-800">Needs your action</h2>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left text-[10px]">
              <thead className="bg-slate-50 text-[9px] text-slate-500">
                <tr>
                  <th className="w-[35%] px-4 py-2 font-medium">Protocol</th>
                  <th className="w-[22%] px-2 py-2 font-medium">Action</th>
                  <th className="w-[14%] px-2 py-2 font-medium">Review type</th>
                  <th className="w-[17%] px-2 py-2 font-medium">Due</th>
                  <th className="w-[12%] px-2 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr className="align-top">
                  <td className="px-4 py-2.5">
                    <p className="font-medium leading-4">Diabetes Self-Care Practices in Rural Barangays</p>
                    <p className="mt-0.5 text-[9px] text-slate-400">2026-129-KALOPEZ-Diabetes</p>
                  </td>
                  <td className="px-2 py-2.5 leading-4">Consolidate and issue decision</td>
                  <td className="px-2 py-2.5">Expedited</td>
                  <td className="px-2 py-2.5">
                    <p>Oct 21, 2026</p>
                    <p className="text-[9px] text-red-600">Overdue by 1 day</p>
                  </td>
                  <td className="px-2 py-2.5">
                    <Link to={`${dashboardRolePaths['irb-chairperson']}/decisions`} className="rounded-md border border-slate-300 px-2 py-1 font-semibold hover:bg-slate-50">
                      Decide
                    </Link>
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="px-4 py-2.5">
                    <p className="font-medium leading-4">Test Anxiety Among Senior High School Students</p>
                    <p className="mt-0.5 text-[9px] text-slate-400">2026-118-MDLIM-TestAnxiety</p>
                  </td>
                  <td className="px-2 py-2.5 leading-4">Preside over Full Board deliberation</td>
                  <td className="px-2 py-2.5">Full Board</td>
                  <td className="px-2 py-2.5">Today, 1:00 PM</td>
                  <td className="px-2 py-2.5">
                    <Link to={`${dashboardRolePaths['irb-chairperson']}/full-board-meetings`} className="rounded-md border border-slate-300 px-2 py-1 font-semibold hover:bg-slate-50">
                      Meeting
                    </Link>
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="px-4 py-2.5">
                    <p className="font-medium leading-4">Patient Satisfaction with Telehealth Consultations</p>
                    <p className="mt-0.5 text-[9px] text-slate-400">2026-127-NCRAMOS-Telehealth</p>
                  </td>
                  <td className="px-2 py-2.5 leading-4">Assign a scientist and a non-scientist</td>
                  <td className="px-2 py-2.5">Expedited</td>
                  <td className="px-2 py-2.5">
                    <p>Nov 18, 2026</p>
                    <p className="text-[9px] text-slate-400">Decision target</p>
                  </td>
                  <td className="px-2 py-2.5">
                    <Link to={`${dashboardRolePaths['irb-chairperson']}/reviewer-assignment`} className="rounded-md border border-slate-300 px-2 py-1 font-semibold hover:bg-slate-50">
                      Assign
                    </Link>
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="px-4 py-2.5">
                    <p className="font-medium leading-4">Migration Patterns from Public Census Data</p>
                    <p className="mt-0.5 text-[9px] text-slate-400">2026-124-RTGARCIA-Census</p>
                  </td>
                  <td className="px-2 py-2.5 leading-4">Classify review type</td>
                  <td className="px-2 py-2.5">—</td>
                  <td className="px-2 py-2.5">Completeness Oct 19</td>
                  <td className="px-2 py-2.5">
                    <Link to={`${dashboardRolePaths['irb-chairperson']}/classification`} className="rounded-md border border-slate-300 px-2 py-1 font-semibold hover:bg-slate-50">
                      Classify
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="px-4 py-3">
              <h2 className="text-[12px] font-bold">Reviewer workload</h2>
              <p className="mt-1 text-[10px] text-slate-500">Active reviews per reviewer</p>
              <div className="mt-3 space-y-2.5">
                {[
                  ['Dr. Carmela Ocampo', '3', '60%'],
                  ['Dr. Grace Tan', '2', '40%'],
                  ['Prof. Ramon Lising', '2', '40%'],
                  ['Atty. Joel Mendoza', '1', '20%'],
                  ['Liza Manalo', '1', '20%'],
                ].map(([name, count, width]) => (
                  <div key={name} className="flex items-center gap-2 text-[9px]">
                    <span className="w-[104px] shrink-0 truncate text-slate-600">{name}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="block h-full rounded-full bg-[#921f32]" style={{ width }} />
                    </span>
                    <span className="w-3 text-right font-semibold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
            <Link
              to={`${dashboardRolePaths['irb-chairperson']}/reviewer-assignment`}
              className="flex items-center gap-1 border-t border-slate-100 px-4 py-3 text-[10px] font-semibold text-[#921f32] hover:bg-slate-50"
            >
              Open reviewer assignment
              <Icon noobserver icon="mdi:chevron-right" className="text-sm" />
            </Link>
          </section>

          <section className="rounded-xl border border-violet-200 bg-white p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                <Icon noobserver icon="mdi:calendar-blank-outline" className="text-sm" />
              </span>
              <div>
                <h2 className="text-[11px] font-bold">Full Board meeting</h2>
                <p className="mt-0.5 text-[10px] text-slate-500">Oct 22, 2026, 1:00 PM</p>
              </div>
            </div>
            <div className="mt-3 space-y-2 text-[10px]">
              <div>
                <p className="text-[9px] text-slate-500">Agenda</p>
                <p className="mt-0.5">2026-118 initial review; 2026-088 deviation report</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-500">Members confirmed</p>
                <p className="mt-0.5">7 of 9 voting members</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default ChairpersonHome
