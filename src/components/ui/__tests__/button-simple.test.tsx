import { render, screen, fireEvent } from '@testing-library/react'
import { Button } from '../button'

describe('Button Simple Tests', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>)
    const button = screen.getByRole('button', { name: /Click me/i })
    expect(button).toBeInTheDocument()
  })

  it('handles click events', () => {
    const handleClick = jest.fn()
    render(<Button onClick={handleClick}>Click me</Button>)
    const button = screen.getByRole('button', { name: /Click me/i })
    fireEvent.click(button)
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('is disabled when disabled prop is true', () => {
    const handleClick = jest.fn()
    render(<Button disabled onClick={handleClick}>Disabled</Button>)
    const button = screen.getByRole('button', { name: /Disabled/i })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(handleClick).not.toHaveBeenCalled()
  })

  it('applies custom className', () => {
    render(<Button className="custom-class">Custom</Button>)
    const button = screen.getByRole('button', { name: /Custom/i })
    expect(button).toHaveClass('custom-class')
  })

  it('renders as link when asChild is true', () => {
    render(
      <Button asChild>
        <a href="https://example.com">Link</a>
      </Button>
    )
    const link = screen.getByRole('link', { name: /Link/i })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', 'https://example.com')
  })

  it('has proper accessibility attributes', () => {
    render(<Button aria-label="Accessible button">Button</Button>)
    const button = screen.getByRole('button', { name: /Accessible button/i })
    expect(button).toHaveAttribute('aria-label', 'Accessible button')
  })

  it('supports type attribute', () => {
    render(<Button type="submit">Submit</Button>)
    const button = screen.getByRole('button', { name: /Submit/i })
    expect(button).toHaveAttribute('type', 'submit')
  })
})