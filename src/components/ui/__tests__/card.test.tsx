import { render, screen } from '@testing-library/react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../card'

describe('Card Components', () => {
  describe('Card', () => {
    it('renders card with default props', () => {
      render(<Card>Card content</Card>)
      const card = screen.getByText('Card content')
      expect(card).toBeInTheDocument()
      expect(card).toHaveClass('rounded-lg', 'border', 'bg-card', 'text-card-foreground', 'shadow-sm')
    })

    it('applies custom className', () => {
      render(<Card className="custom-class">Custom Card</Card>)
      const card = screen.getByText('Custom Card')
      expect(card).toHaveClass('custom-class')
    })

    it('forwards ref correctly', () => {
      const ref = jest.fn()
      render(<Card ref={ref}>Ref Card</Card>)
      expect(ref).toHaveBeenCalled()
    })
  })

  describe('CardHeader', () => {
    it('renders card header', () => {
      render(
        <Card>
          <CardHeader>Header content</CardHeader>
        </Card>
      )
      const header = screen.getByText('Header content')
      expect(header).toBeInTheDocument()
      expect(header).toHaveClass('flex', 'flex-col', 'space-y-1.5', 'p-6')
    })

    it('applies custom className', () => {
      render(
        <Card>
          <CardHeader className="custom-header">Custom Header</CardHeader>
        </Card>
      )
      const header = screen.getByText('Custom Header')
      expect(header).toHaveClass('custom-header')
    })
  })

  describe('CardTitle', () => {
    it('renders card title', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Card Title</CardTitle>
          </CardHeader>
        </Card>
      )
      const title = screen.getByText('Card Title')
      expect(title).toBeInTheDocument()
      expect(title).toHaveClass('text-2xl', 'font-semibold', 'leading-none', 'tracking-tight')
    })

    it('applies custom className', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle className="custom-title">Custom Title</CardTitle>
          </CardHeader>
        </Card>
      )
      const title = screen.getByText('Custom Title')
      expect(title).toHaveClass('custom-title')
    })

    it('renders with different heading levels', () => {
      const { container: h3Container, unmount: unmountH3 } = render(
        <Card>
          <CardHeader>
            <CardTitle as="h3">H3 Title</CardTitle>
          </CardHeader>
        </Card>
      )
      const h3 = screen.getByRole('heading', { name: /H3 Title/i, level: 3 })
      expect(h3).toBeInTheDocument()
      unmountH3()
    })
  })

  describe('CardDescription', () => {
    it('renders card description', () => {
      render(
        <Card>
          <CardHeader>
            <CardDescription>Card description</CardDescription>
          </CardHeader>
        </Card>
      )
      const description = screen.getByText('Card description')
      expect(description).toBeInTheDocument()
      expect(description).toHaveClass('text-sm', 'text-muted-foreground')
    })

    it('applies custom className', () => {
      render(
        <Card>
          <CardHeader>
            <CardDescription className="custom-description">Custom Description</CardDescription>
          </CardHeader>
        </Card>
      )
      const description = screen.getByText('Custom Description')
      expect(description).toHaveClass('custom-description')
    })
  })

  describe('CardContent', () => {
    it('renders card content', () => {
      render(
        <Card>
          <CardContent>Card content</CardContent>
        </Card>
      )
      const content = screen.getByText('Card content')
      expect(content).toBeInTheDocument()
      expect(content).toHaveClass('p-6', 'pt-0')
    })

    it('applies custom className', () => {
      render(
        <Card>
          <CardContent className="custom-content">Custom Content</CardContent>
        </Card>
      )
      const content = screen.getByText('Custom Content')
      expect(content).toHaveClass('custom-content')
    })
  })

  describe('CardFooter', () => {
    it('renders card footer', () => {
      render(
        <Card>
          <CardFooter>Card footer</CardFooter>
        </Card>
      )
      const footer = screen.getByText('Card footer')
      expect(footer).toBeInTheDocument()
      expect(footer).toHaveClass('flex', 'items-center', 'p-6', 'pt-0')
    })

    it('applies custom className', () => {
      render(
        <Card>
          <CardFooter className="custom-footer">Custom Footer</CardFooter>
        </Card>
      )
      const footer = screen.getByText('Custom Footer')
      expect(footer).toHaveClass('custom-footer')
    })
  })

  describe('Complete Card Structure', () => {
    it('renders complete card with all components', () => {
      render(
        <Card className="complete-card">
          <CardHeader className="complete-header">
            <CardTitle className="complete-title">Complete Card</CardTitle>
            <CardDescription className="complete-description">This is a complete card example</CardDescription>
          </CardHeader>
          <CardContent className="complete-content">
            <p>This is the main content of the card.</p>
          </CardContent>
          <CardFooter className="complete-footer">
            <button>Action</button>
          </CardFooter>
        </Card>
      )

      expect(screen.getByText('Complete Card')).toBeInTheDocument()
      expect(screen.getByText('This is a complete card example')).toBeInTheDocument()
      expect(screen.getByText('This is the main content of the card.')).toBeInTheDocument()
      expect(screen.getByText('Action')).toBeInTheDocument()
      
      const card = screen.getByText('Complete Card').closest('.rounded-lg')
      expect(card).toHaveClass('complete-card')
    })

    it('maintains proper accessibility structure', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Accessible Card</CardTitle>
            <CardDescription>Card with proper accessibility</CardDescription>
          </CardHeader>
          <CardContent>
            <p>Content goes here</p>
          </CardContent>
        </Card>
      )

      const title = screen.getByRole('heading', { name: /Accessible Card/i })
      expect(title).toBeInTheDocument()
      
      const description = screen.getByText('Card with proper accessibility')
      expect(description).toBeInTheDocument()
      
      const content = screen.getByText('Content goes here')
      expect(content).toBeInTheDocument()
    })
  })
})