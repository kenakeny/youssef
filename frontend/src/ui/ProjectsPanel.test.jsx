// Contract: docs/contracts/ui.md
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ProjectsPanel from './ProjectsPanel.jsx'
import { jsonResponse, renderWithInput } from './testutil.jsx'

const PROJECTS = [
  {
    id: 'bemo',
    title: 'BEMO',
    summary: 'Autonomous hospital robot',
    description: 'ROS 2 Jazzy and Gazebo Harmonic delivery robot.',
    stack: ['Python', 'ROS 2', 'SLAM'],
    repo_url: null,
    demo_url: null,
    featured: true,
    category: 'systems',
    highlight: 'ROS 2 · SLAM',
  },
  {
    id: 'loan-default',
    title: 'Loan Default Risk',
    summary: 'Leakage-safe default classification',
    description: 'CatBoost classification pipeline.',
    stack: ['Python', 'CatBoost'],
    repo_url: null,
    demo_url: null,
    featured: false,
    category: 'ai-ml',
    highlight: '0.8024 ROC-AUC',
  },
  {
    id: 'lumen',
    title: 'Lumen',
    summary: '3D dungeon crawler',
    description: 'Procedural rooms in Panda3D.',
    stack: ['Python', 'Panda3D'],
    repo_url: 'https://github.com/kenakeny/Lumen',
    demo_url: null,
    featured: false,
    category: 'games',
    highlight: 'Procedural 3D',
  },
]

beforeEach(() => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(PROJECTS))))
afterEach(() => vi.unstubAllGlobals())

describe('ProjectsPanel', () => {
  it('defaults to the Featured tab and shows highlight pills', async () => {
    renderWithInput(<ProjectsPanel onClose={() => {}} />)
    await screen.findByText('BEMO')
    expect(screen.getByText('ROS 2 · SLAM')).toBeTruthy()
    expect(screen.queryByText('Loan Default Risk')).toBeNull()
    expect(screen.queryByText('Lumen')).toBeNull()
  })

  it('switches between All and category tabs', async () => {
    renderWithInput(<ProjectsPanel onClose={() => {}} />)
    await screen.findByText('BEMO')

    fireEvent.click(screen.getByRole('tab', { name: 'All' }))
    expect(screen.getByText('BEMO')).toBeTruthy()
    expect(screen.getByText('Loan Default Risk')).toBeTruthy()
    expect(screen.getByText('Lumen')).toBeTruthy()

    fireEvent.click(screen.getByRole('tab', { name: 'AI & ML' }))
    expect(screen.getByText('Loan Default Risk')).toBeTruthy()
    expect(screen.queryByText('BEMO')).toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: 'Games' }))
    expect(screen.getByText('Lumen')).toBeTruthy()
    expect(screen.queryByText('Loan Default Risk')).toBeNull()
  })

  it('opens a project detail view and hides tabs while viewing details', async () => {
    renderWithInput(<ProjectsPanel onClose={() => {}} />)
    await screen.findByText('BEMO')

    fireEvent.click(screen.getByText('BEMO'))
    expect(screen.getByText('ROS 2 Jazzy and Gazebo Harmonic delivery robot.')).toBeTruthy()
    expect(screen.queryByRole('tablist')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '< All projects' }))
    expect(screen.getByRole('tablist')).toBeTruthy()
  })

  it('deep-links directly to a non-featured project by projectId', async () => {
    renderWithInput(<ProjectsPanel onClose={() => {}} params={{ projectId: 'lumen' }} />)
    await screen.findByText('Procedural rooms in Panda3D.')
    expect(screen.getByRole('link', { name: /Repo/ })).toBeTruthy()
  })
})
