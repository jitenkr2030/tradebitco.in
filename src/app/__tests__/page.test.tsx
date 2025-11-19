import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import HomePage from '../page'
import { useRouter } from 'next/router'

// Mock the useRouter hook
jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}))

describe('HomePage', () => {
  const mockPush = jest.fn()

  beforeEach(() => {
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      route: '/',
      pathname: '/',
      query: {},
      asPath: '/',
    })
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders the main heading', () => {
    render(<HomePage />)
    expect(screen.getByText('Trade Bitcoin with')).toBeInTheDocument()
    expect(screen.getByText('Superhuman Intelligence')).toBeInTheDocument()
  })

  it('renders the navigation', () => {
    render(<HomePage />)
    
    // Check for brand
    const navLinks = screen.getAllByText('TradeBitcoin')
    expect(navLinks.length).toBeGreaterThan(0)
    
    // Check for navigation links using more specific selectors
    const featuresLink = screen.getByRole('link', { name: /Features/i })
    expect(featuresLink).toBeInTheDocument()
    
    const pricingLink = screen.getByRole('link', { name: /Pricing/i })
    expect(pricingLink).toBeInTheDocument()
    
    const demoLink = screen.getByRole('link', { name: /Demo/i })
    expect(demoLink).toBeInTheDocument()
    
    const reviewsLink = screen.getByRole('link', { name: /Reviews/i })
    expect(reviewsLink).toBeInTheDocument()
  })

  it('renders the hero section', () => {
    render(<HomePage />)
    expect(screen.getByText('AI-Powered Trading Platform')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Experience the future of cryptocurrency trading with advanced AI analytics, automated trading bots, and real-time market insights that give you the edge.'
      )
    ).toBeInTheDocument()
  })

  it('renders CTA buttons', () => {
    render(<HomePage />)
    expect(screen.getByText('Start Trading Free')).toBeInTheDocument()
    expect(screen.getByText('Watch Demo')).toBeInTheDocument()
  })

  it('renders trust indicators', () => {
    render(<HomePage />)
    expect(screen.getByText('Bank-Level Security')).toBeInTheDocument()
    expect(screen.getByText('150K+ Active Traders')).toBeInTheDocument()
    expect(screen.getByText('99.9% Uptime')).toBeInTheDocument()
  })

  it('renders features section', () => {
    render(<HomePage />)
    expect(screen.getByText('Powerful Features')).toBeInTheDocument()
    expect(screen.getByText('Everything You Need to Succeed')).toBeInTheDocument()
    expect(screen.getByText('AI Trading Bots')).toBeInTheDocument()
    expect(screen.getByText('Advanced Analytics')).toBeInTheDocument()
    expect(screen.getByText('Enterprise Security')).toBeInTheDocument()
    expect(screen.getByText('Lightning Fast')).toBeInTheDocument()
  })

  it('renders trading strategies in AI Trading Bots card', () => {
    render(<HomePage />)
    const gridTradingElements = screen.getAllByText('Grid Trading')
    expect(gridTradingElements.length).toBeGreaterThan(0)
    expect(screen.getByText('DCA Strategies')).toBeInTheDocument()
    expect(screen.getByText('Mean Reversion')).toBeInTheDocument()
    expect(screen.getByText('+4 More Advanced Strategies')).toBeInTheDocument()
    
    // Check that Trend Following exists somewhere on the page
    const trendFollowingElements = screen.getAllByText('Trend Following')
    expect(trendFollowingElements.length).toBeGreaterThan(0)
  })

  it('renders analytics features', () => {
    render(<HomePage />)
    expect(screen.getByText('Technical Indicators')).toBeInTheDocument()
    expect(screen.getByText('Market Depth')).toBeInTheDocument()
    const sentimentElements = screen.getAllByText('Sentiment Analysis')
    expect(sentimentElements.length).toBeGreaterThan(0)
    expect(screen.getByText('ML Predictions')).toBeInTheDocument()
  })

  it('renders security features', () => {
    render(<HomePage />)
    expect(screen.getByText('2FA Authentication')).toBeInTheDocument()
    expect(screen.getByText('Cold Storage')).toBeInTheDocument()
    expect(screen.getByText('Audit Logs')).toBeInTheDocument()
  })

  it('renders performance features', () => {
    render(<HomePage />)
    expect(screen.getByText('Sub-second Execution')).toBeInTheDocument()
    expect(screen.getByText('Real-time Data')).toBeInTheDocument()
    expect(screen.getByText('Global Servers')).toBeInTheDocument()
  })

  it('has interactive demo section', () => {
    render(<HomePage />)
    expect(screen.getByText('Live Demo')).toBeInTheDocument()
    expect(screen.getByText('Experience the Platform')).toBeInTheDocument()
  })

  it('has proper accessibility attributes', () => {
    render(<HomePage />)
    
    // Check for proper heading hierarchy
    const mainHeading = screen.getByRole('heading', { name: /Trade Bitcoin with/i })
    expect(mainHeading).toBeInTheDocument()
    
    // Check for navigation landmarks
    const navigation = screen.getByRole('navigation')
    expect(navigation).toBeInTheDocument()
    
    // Check for button accessibility
    const ctaButtons = screen.getAllByRole('button')
    ctaButtons.forEach(button => {
      expect(button).toBeEnabled()
    })
  })

  it('displays animated elements', () => {
    render(<HomePage />)
    
    // Check for animated background elements
    const animatedElements = document.querySelectorAll('.animate-pulse')
    expect(animatedElements.length).toBeGreaterThan(0)
    
    // Check for floating elements
    const floatElements = document.querySelectorAll('.animate-float')
    expect(floatElements.length).toBeGreaterThan(0)
  })

  it('shows proper badge indicators', () => {
    render(<HomePage />)
    
    // Check for strategy count badge
    const strategyBadge = screen.getByText('8 Strategies')
    expect(strategyBadge).toBeInTheDocument()
    
    // Check for AI-powered badge - use getAllByText since it appears multiple times
    const aiBadges = screen.getAllByText('AI-Powered')
    expect(aiBadges.length).toBeGreaterThan(0)
  })

  it('has proper gradient styling', () => {
    render(<HomePage />)
    
    // Check for gradient text
    const gradientText = screen.getByText('Superhuman Intelligence')
    expect(gradientText).toHaveClass('bg-gradient-to-r', 'from-blue-400', 'to-purple-400', 'bg-clip-text', 'text-transparent')
  })
})