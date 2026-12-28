import { beforeEach, describe, expect, it } from 'vitest'
import { DELETE, GET, POST, PUT } from '../../api/admin/planning'
import { GET as getSpace } from '../../api/space'
import { createConnectedMember } from '../support/members'
import { call, openAdminSession } from '../support/request'

const WEEK = '?from=2026-12-28&to=2027-01-03'
const NEXT_WEEK = '?from=2027-01-04&to=2027-01-10'
const CANCELLATION = { sessionId: 'thursday-1800', day: '2026-12-31', reason: 'Réveillon' }
const COURSE = {
  firstDay: '2026-12-29',
  weekly: true,
  start: '08:00',
  end: '09:30',
  audience: 'ba',
  coachIds: ['paul-marius'],
}

let admin: string
beforeEach(async () => {
  admin = await openAdminSession()
})

const read = async (week = WEEK) => (await call(GET, `admin/planning${week}`, { cookie: admin })).data
const cancel = (body: unknown) => call(PUT, `admin/planning${WEEK}`, { method: 'PUT', cookie: admin, body })
const add = (body: unknown) => call(POST, `admin/planning${WEEK}`, { method: 'POST', cookie: admin, body })
const remove = (params: string) =>
  call(DELETE, `admin/planning${WEEK}&${params}`, { method: 'DELETE', cookie: admin })

describe('annulation', () => {
  it('s’affiche chez l’adhérent, puis disparaît une fois le cours rétabli', async () => {
    const { cookie } = await createConnectedMember(admin)
    const readAsMember = async () => (await call(getSpace, `space${WEEK}`, { cookie })).data
    await cancel(CANCELLATION)
    expect(await readAsMember()).toEqual({ cancellations: [CANCELLATION], courses: [] })
    await remove(`session=${CANCELLATION.sessionId}&day=${CANCELLATION.day}`)
    expect(await readAsMember()).toEqual({ cancellations: [], courses: [] })
  })

  it('remplace la raison précédente, et ne concerne que ce jour', async () => {
    await cancel(CANCELLATION)
    await cancel({ ...CANCELLATION, reason: ' Coach absent ' })
    expect((await read()).cancellations).toEqual([{ ...CANCELLATION, reason: 'Coach absent' }])
    expect((await read(NEXT_WEEK)).cancellations).toEqual([])
  })

  it.each([{ reason: ' ' }, { reason: 'x'.repeat(121) }, { day: '2026-02-31' }, { sessionId: "x'; --" }])(
    'refuse %j',
    async (wrong) => {
      expect((await cancel({ ...CANCELLATION, ...wrong })).status).toBe(400)
      expect((await read()).cancellations).toEqual([])
    },
  )
})

describe('cours ajouté', () => {
  it('revient chaque semaine, à partir de son premier jour', async () => {
    const { data } = await add(COURSE)
    expect(data.courses).toEqual([{ id: expect.any(String), ...COURSE }])
    expect((await read(NEXT_WEEK)).courses).toHaveLength(1)
    expect((await read('?from=2026-12-21&to=2026-12-27')).courses).toEqual([])
  })

  it('n’apparaît que sa semaine s’il a lieu une seule fois', async () => {
    await add({ ...COURSE, weekly: false })
    expect((await read()).courses).toHaveLength(1)
    expect((await read(NEXT_WEEK)).courses).toEqual([])
  })

  it('est supprimé avec ses annulations', async () => {
    const { id } = (await add(COURSE)).data.courses[0]
    await cancel({ ...CANCELLATION, sessionId: id, day: COURSE.firstDay })
    expect((await remove(`course=${id}`)).data).toEqual({ cancellations: [], courses: [] })
  })

  it.each([
    { end: '08:00' },
    { start: '25:00', end: '26:00' },
    { start: '8:00' },
    { audience: 'tous' },
    { weekly: 'oui' },
    { coachIds: ['<script>'] },
    { firstDay: 'demain' },
  ])('refuse %j', async (wrong) => {
    expect((await add({ ...COURSE, ...wrong })).status).toBe(400)
    expect((await read()).courses).toEqual([])
  })
})

it('refuse une semaine invalide', async () => {
  expect((await call(GET, 'admin/planning', { cookie: admin })).status).toBe(400)
  expect((await call(GET, 'admin/planning?from=x&to=2027-01-03', { cookie: admin })).status).toBe(400)
})
