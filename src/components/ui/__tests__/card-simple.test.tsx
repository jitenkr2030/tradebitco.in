import { render, screen } from '@testing-library/react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../card'

describe('Card Simple Tests', () => {
  it('renders card with content', () => {
    render(<Card>Card content</Card>)
    const card = screen.getByText('Card content')
    expect(card).toBeInTheDocument()
  })

  it('applies custom className', () => {
    render(<Card className="custom-class">Custom Card</Card>)
    const card = screen.getByText('Custom Card')
    expect(card).toHaveClass('custom-class')
  })

  it('renders card header', () => {
    render(
      <Card>
        <CardHeader>Header content</CardHeader>
      </Card>
    )
    const header = screen.getByText('Header content')
    expect(header).toBeInTheDocument()
  })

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
  })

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
  })

  it('renders card content', () => {
    render(
      <Card>
        <CardContent>Card content</CardContent>
      </Card>
    )
    const content = screen.getByText('Card content')
    expect(content).toBeInTheDocument()
  })

  it('renders card footer', () => {
    render(
      <Card>
        <CardFooter>Card footer</CardFooter>
      </Card>
    )
    const footer = screen.getByText('Card footer')
    expect(footer).toBeInTheDocument()
  })

  it('renders complete card structure', () => {
    render(
      <Card className="complete-card">
        <CardHeader>
          <CardTitle>Complete Card</CardTitle>
          <CardDescription>This is a complete card example</CardDescription>
        </CardHeader>
        <CardContent>
          <p>This is the main content of the card.</p>
        </CardContent>
        <CardFooter>
          <button>Action</button>
        </CardFooter>
      </Card>
    )

    expect(screen.getByText('Complete Card')).toBeInTheDocument()
    expect(screen.getByText('This is a complete card example')).toBeInTheDocument()
    expect(screen.getByText('This is the main content of the card.')).toBeInTheDocument()
    expect(screen.getByText('Action')).toBeInTheDocument()
  })

  it('applies custom className to all components', () => {
    render(
      <Card className="custom-card">
        <CardHeader className="custom-header">
          <CardTitle className="custom-title">Custom Title</CardTitle>
          <CardDescription className="custom-description">Custom Description</CardDescription>
        </CardHeader>
        <CardContent className="custom-content">
          <p>Custom Content</p>
        </CardContent>
        <CardFooter className="custom-footer">
          <button>Custom Action</button>
        </CardFooter>
      </Card>
    )

    expect(screen.getByText('Custom Title').closest('.custom-title')).toBeInTheDocument()
    expect(screen.getByText('Custom Description').closest('.custom-description')).toBeInTheDocument()
    expect(screen.getByText('Custom Content').closest('.custom-content')).toBeInTheDocument()
    expect(screen.getByText('Custom Action').closest('.custom-footer')).toBeInTheDocument()
  })
})