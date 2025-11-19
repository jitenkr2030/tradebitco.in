import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HomePage from '../../app/page'

describe('Navigation API Dropdown', () => {
  beforeEach(() => {
    render(<HomePage />)
  })

  it('renders API dropdown in navigation', () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    expect(apiLink).toBeInTheDocument()
    expect(apiLink).toHaveTextContent('API')
  })

  it('displays chevron down icon in API link', () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    const chevronIcon = apiLink.querySelector('svg')
    expect(chevronIcon).toBeInTheDocument()
  })

  it('shows dropdown menu on hover', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Simulate hover
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toBeInTheDocument()
      expect(dropdown).toHaveClass('opacity-100', 'visible')
    })
  })

  it('hides dropdown menu when mouse leaves', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toHaveClass('opacity-100', 'visible')
    })
    
    // Hide dropdown
    fireEvent.mouseLeave(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toHaveClass('opacity-0', 'invisible')
    })
  })

  it('contains all expected API documentation links', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      expect(screen.getByText('API Overview')).toBeInTheDocument()
      expect(screen.getByText('Swagger UI')).toBeInTheDocument()
      expect(screen.getByText('API Documentation')).toBeInTheDocument()
      expect(screen.getByText('API Reference')).toBeInTheDocument()
      expect(screen.getByText('OpenAPI Spec')).toBeInTheDocument()
    })
  })

  it('has correct link destinations for API documentation', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const apiOverviewLink = screen.getByText('API Overview')
      expect(apiOverviewLink).toHaveAttribute('href', '/api')
      
      const swaggerUILink = screen.getByText('Swagger UI')
      expect(swaggerUILink).toHaveAttribute('href', '/swagger')
      
      const apiDocsLink = screen.getByText('API Documentation')
      expect(apiDocsLink).toHaveAttribute('href', '/api-docs')
      
      const apiReferenceLink = screen.getByText('API Reference')
      expect(apiReferenceLink).toHaveAttribute('href', '/api-reference')
      
      const openApiSpecLink = screen.getByText('OpenAPI Spec')
      expect(openApiSpecLink).toHaveAttribute('href', '/api/openapi')
    })
  })

  it('maintains proper styling for dropdown items', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdownItems = screen.getAllByRole('link').filter(link => 
        link.closest('.absolute')
      )
      
      dropdownItems.forEach(item => {
        expect(item).toHaveClass('block', 'px-3', 'py-2', 'text-sm', 'text-gray-300', 
          'hover:bg-gray-700', 'hover:text-white', 'rounded')
      })
    })
  })

  it('has proper dropdown container styling', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toHaveClass('bg-gray-800', 'border', 'border-gray-700', 
        'rounded-lg', 'shadow-lg', 'w-64')
    })
  })

  it('is accessible with keyboard navigation', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Focus on API link
    apiLink.focus()
    
    // Simulate keyboard interaction to show dropdown
    fireEvent.keyDown(apiLink, { key: 'Enter' })
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toBeInTheDocument()
    })
  })

  it('works with touch devices', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Simulate touch interaction
    fireEvent.touchStart(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toBeInTheDocument()
    })
  })

  it('maintains z-index for proper layering', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toHaveClass('z-50')
    })
  })

  it('has smooth transitions', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toHaveClass('transition-all', 'duration-200')
    })
  })

  it('is positioned correctly relative to parent', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdown = screen.getByText('API Overview').closest('.absolute')
      expect(dropdown).toHaveClass('left-0', 'mt-2')
    })
  })

  it('has proper padding and spacing', async () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Show dropdown
    fireEvent.mouseEnter(apiLink)
    
    await waitFor(() => {
      const dropdownContainer = screen.getByText('API Overview').closest('.p-2')
      expect(dropdownContainer).toBeInTheDocument()
    })
  })

  it('integrates seamlessly with existing navigation', () => {
    const navigation = screen.getByRole('navigation')
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    expect(navigation).toContainElement(apiLink)
    
    // Check that other navigation links are still present
    expect(screen.getByRole('link', { name: /Features/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Pricing/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Demo/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Reviews/i })).toBeInTheDocument()
  })

  it('has responsive behavior', () => {
    const apiLink = screen.getByRole('link', { name: /API/i })
    
    // Check if the API link is in the main navigation (hidden on mobile)
    const mainNav = screen.getByRole('navigation').querySelector('.hidden.md\\:flex')
    expect(mainNav).toContainElement(apiLink)
  })
})