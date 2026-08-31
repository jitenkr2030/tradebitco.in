import { render, screen, fireEvent } from '@testing-library/react'
import { Button } from '../button'

describe('Button', () => {
  it('renders button with default props', () => {
    render(<Button>Click me</Button>)
    const button = screen.getByRole('button', { name: /Click me/i })
    expect(button).toBeInTheDocument()
    expect(button).toHaveClass('inline-flex', 'items-center', 'justify-center', 'rounded-md', 'text-sm', 'font-medium', 'ring-offset-background', 'transition-colors', 'focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-ring', 'focus-visible:ring-offset-2', 'disabled:pointer-events-none', 'disabled:opacity-50')
  })

  it('renders button with variant', () => {
    render(<Button variant="destructive">Delete</Button>)
    const button = screen.getByRole('button', { name: /Delete/i })
    expect(button).toHaveClass('bg-destructive', 'text-destructive-foreground', 'hover:bg-destructive/90')
  })

  it('renders button with size', () => {
    render(<Button size="lg">Large Button</Button>)
    const button = screen.getByRole('button', { name: /Large Button/i })
    expect(button).toHaveClass('h-11', 'rounded-md', 'px-8')
  })

  it('renders button as child when asChild is true', () => {
    render(
      <Button asChild>
        <a href="https://example.com">Link</a>
      </Button>
    )
    const link = screen.getByRole('link', { name: /Link/i })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', 'https://example.com')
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

  it('forwards ref correctly', () => {
    const ref = jest.fn()
    render(<Button ref={ref}>Ref Button</Button>)
    expect(ref).toHaveBeenCalled()
  })

  it('renders with different variants', () => {
    const variants = ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link']
    
    variants.forEach(variant => {
      const { container, unmount } = render(
        <Button variant={variant as any}>{variant}</Button>
      )
      const button = screen.getByRole('button', { name: new RegExp(variant, 'i') })
      expect(button).toBeInTheDocument()
      unmount()
    })
  })

  it('renders with different sizes', () => {
    const sizes = ['default', 'sm', 'lg', 'icon']
    
    sizes.forEach(size => {
      const { container, unmount } = render(
        <Button size={size as any}>{size}</Button>
      )
      const button = screen.getByRole('button', { name: new RegExp(size, 'i') })
      expect(button).toBeInTheDocument()
      unmount()
    })
  })

  it('handles loading state', () => {
    render(<Button loading>Loading</Button>)
    const button = screen.getByRole('button', { name: /Loading/i })
    expect(button).toBeDisabled()
    expect(button).toHaveClass('disabled:pointer-events-none', 'disabled:opacity-50')
  })

  it('renders icon button correctly', () => {
    render(<Button size="icon">🚀</Button>)
    const button = screen.getByRole('button', { name: /🚀/i })
    expect(button).toHaveClass('h-10', 'w-10')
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

  it('supports custom data attributes', () => {
    render(<Button data-testid="custom-button">Custom</Button>)
    const button = screen.getByTestId('custom-button')
    expect(button).toBeInTheDocument()
  })
})