import { z } from 'zod'
import menu from './data/menu.json'

const itemSchema = z.object({ type: z.string(), title: z.string().optional(), url: z.string().optional() }).passthrough()
const sectionSchema = z.object({ heading: z.string().optional(), items: z.array(itemSchema).default([]) }).passthrough()
const unitSchema = z.object({ slug: z.string(), shortTitle: z.string(), title: z.string().optional(), sections: z.array(sectionSchema).default([]) }).passthrough()
const courseSchema = z.object({ slug: z.string(), title: z.string(), label: z.string().optional(), levelGroup: z.string().optional(), cefr: z.string().optional(), units: z.array(unitSchema).optional(), sections: z.array(sectionSchema).optional() }).passthrough()

const modules = import.meta.glob('./data/*.json', { eager: true, import: 'default' })
export const siteConfig = menu
export const courses = Object.fromEntries(Object.entries(modules).map(([path, data]) => {
  if (path.endsWith('/menu.json')) return [null, null]
  const parsed = courseSchema.safeParse(data)
  if (!parsed.success) console.warn(`Course data validation warning: ${path}`, parsed.error.flatten())
  return [data.slug, data]
}).filter(([slug]) => slug))
export const menuCourses = (menu.menu || []).map(entry => ({ ...entry, data: courses[entry.slug] })).filter(entry => entry.data)

export function getSections(course, unitSlug) {
  if (course?.units?.length) return course.units.find(unit => unit.slug === unitSlug)?.sections || []
  return course?.sections || []
}
export function getAllItems(course) {
  const sections = course?.units?.length ? course.units.flatMap(u => u.sections || []) : (course?.sections || [])
  return sections.flatMap(section => (section.items || []).filter(item => item.type !== 'note').map(item => ({ ...item, topic: section.heading || 'General', courseSlug: course.slug, courseTitle: course.title })))
}
export function getCourseStats(course) {
  const items = getAllItems(course)
  return { total: items.length, units: course.units?.length || 0, types: items.reduce((acc, item) => { acc[item.type] = (acc[item.type] || 0) + 1; return acc }, {}) }
}
