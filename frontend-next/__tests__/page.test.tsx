
import { render, screen } from '@testing-library/react'
import Home from '@/app/page'

it('renders the navigation bar', () => {
  render(<Home />)

  const nav = screen.getByRole('navigation')

  expect(nav).toBeInTheDocument()
})
