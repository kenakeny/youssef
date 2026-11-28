// Shared section ids (docs/SPEC.md). World buildings and UI panels both key off these.
export const SECTIONS = Object.freeze({
  ABOUT: 'about',
  EXPERIENCE: 'experience',
  PROJECTS: 'projects',
  SKILLS: 'skills',
  GITHUB: 'github',
  CONTACT: 'contact',
})
export const SECTION_IDS = Object.values(SECTIONS)
export const SECTION_LABELS = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  github: 'GitHub',
  contact: 'Contact',
}
