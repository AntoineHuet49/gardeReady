import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { makeUser, renderWithProviders } from '../../../test/render'
import AppLayout from '../AppLayout'

describe('AppLayout', () => {
  it('affiche le lien Admin pour un admin', () => {
    renderWithProviders(<AppLayout title="t">x</AppLayout>, { user: makeUser('admin') })
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
  })

  it("n'affiche pas le lien Admin pour un utilisateur simple", () => {
    renderWithProviders(<AppLayout title="t">x</AppLayout>, { user: makeUser('user') })
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })
  it('replie les liens derrière « ☰ Menu » sur mobile et le referme après un clic', async () => {
    renderWithProviders(<AppLayout title="t">x</AppLayout>, { user: makeUser('admin') })
    const toggle = screen.getByRole('button', { name: '☰ Menu' })
    const links = screen.getByRole('link', { name: 'Admin' }).parentElement as HTMLElement

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(links).toHaveClass('hidden', 'md:flex')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(links).not.toHaveClass('hidden')
    await userEvent.click(screen.getByRole('link', { name: 'Planning' }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})
