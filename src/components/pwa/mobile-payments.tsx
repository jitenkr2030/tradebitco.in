"use client"

import { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  CreditCard, 
  Smartphone, 
  Apple, 
  Chrome, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  Shield,
  Zap,
  DollarSign,
  Lock,
  Clock,
  TrendingUp
} from "lucide-react"

interface MobilePaymentProps {
  amount?: number
  currency?: string
  onSuccess?: (paymentResult: any) => void
  onError?: (error: string) => void
}

interface PaymentMethod {
  id: string
  name: string
  icon: React.ReactNode
  available: boolean
  description: string
}

export default function MobilePayment({ 
  amount = 0, 
  currency = 'USD', 
  onSuccess, 
  onError 
}: MobilePaymentProps) {
  const [selectedMethod, setSelectedMethod] = useState<string>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<boolean>(false)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [isApplePayAvailable, setIsApplePayAvailable] = useState(false)
  const [isGooglePayAvailable, setIsGooglePayAvailable] = useState(false)
  const [cardNumber, setCardNumber] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [cvv, setCvv] = useState('')
  const [cardholderName, setCardholderName] = useState('')

  useEffect(() => {
    checkPaymentAvailability()
    initializePaymentMethods()
  }, [])

  const checkPaymentAvailability = () => {
    // Check Apple Pay availability
    const applePayAvailable = 'ApplePaySession' in window && 
                           typeof (window as any).ApplePaySession?.canMakePayments === 'function' &&
                           (window as any).ApplePaySession.canMakePayments()
    setIsApplePayAvailable(applePayAvailable)

    // Check Google Pay availability
    const googlePayAvailable = 'PaymentRequest' in window
    setIsGooglePayAvailable(googlePayAvailable)

    console.log('Payment availability:', {
      applePay: applePayAvailable,
      googlePay: googlePayAvailable
    })
  }

  const initializePaymentMethods = () => {
    const methods: PaymentMethod[] = [
      {
        id: 'apple_pay',
        name: 'Apple Pay',
        icon: <Apple className="h-5 w-5" />,
        available: isApplePayAvailable,
        description: 'Pay with Touch ID or Face ID'
      },
      {
        id: 'google_pay',
        name: 'Google Pay',
        icon: <Chrome className="h-5 w-5" />,
        available: isGooglePayAvailable,
        description: 'Pay with your Google account'
      },
      {
        id: 'credit_card',
        name: 'Credit Card',
        icon: <CreditCard className="h-5 w-5" />,
        available: true,
        description: 'Pay with your credit or debit card'
      },
      {
        id: 'crypto',
        name: 'Cryptocurrency',
        icon: <TrendingUp className="h-5 w-5" />,
        available: true,
        description: 'Pay with Bitcoin or other crypto'
      }
    ]

    setPaymentMethods(methods)
    
    // Auto-select first available method
    const firstAvailable = methods.find(method => method.available)
    if (firstAvailable) {
      setSelectedMethod(firstAvailable.id)
    }
  }

  const handlePayment = async () => {
    if (!selectedMethod || amount <= 0) {
      setError('Please select a payment method and enter a valid amount')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(false)

    try {
      let paymentResult

      switch (selectedMethod) {
        case 'apple_pay':
          paymentResult = await processApplePay()
          break
        case 'google_pay':
          paymentResult = await processGooglePay()
          break
        case 'credit_card':
          paymentResult = await processCreditCard()
          break
        case 'crypto':
          paymentResult = await processCryptoPayment()
          break
        default:
          throw new Error('Unsupported payment method')
      }

      setSuccess(true)
      if (onSuccess) {
        onSuccess(paymentResult)
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Payment failed'
      setError(errorMessage)
      if (onError) {
        onError(errorMessage)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const processApplePay = async () => {
    if (!isApplePayAvailable) {
      throw new Error('Apple Pay is not available on this device')
    }

    // Create Apple Pay session
    const session = new (window as any).ApplePaySession(3, {
      countryCode: 'US',
      currencyCode: currency,
      merchantCapabilities: ['supports3DS'],
      supportedNetworks: ['visa', 'masterCard', 'amex', 'discover'],
      total: {
        label: 'TradeBitcoin',
        amount: amount.toString(),
      },
    })

    return new Promise((resolve, reject) => {
      session.onvalidatemerchant = async (event) => {
        try {
          // Validate merchant (in real implementation, this would call your backend)
          const merchantSession = await validateApplePayMerchant(event.validationURL)
          session.completeMerchantValidation(merchantSession)
        } catch (error) {
          session.abort()
          reject(error)
        }
      }

      session.onpaymentauthorized = (event) => {
        try {
          // Process payment (in real implementation, this would call your backend)
          processPaymentToken(event.payment.token)
            .then(() => {
              session.completePayment((window as any).ApplePaySession.STATUS_SUCCESS)
              resolve({
                method: 'apple_pay',
                transactionId: generateTransactionId(),
                amount,
                currency,
                timestamp: new Date().toISOString(),
              })
            })
            .catch((error) => {
              session.completePayment((window as any).ApplePaySession.STATUS_FAILURE)
              reject(error)
            })
        } catch (error) {
          session.completePayment((window as any).ApplePaySession.STATUS_FAILURE)
          reject(error)
        }
      }

      session.oncancel = () => {
        reject(new Error('Apple Pay payment was cancelled'))
      }

      session.begin()
    })
  }

  const processGooglePay = async () => {
    if (!isGooglePayAvailable) {
      throw new Error('Google Pay is not available on this device')
    }

    const paymentRequest = new PaymentRequest(
      [{
        supportedMethods: 'https://google.com/pay',
        data: {
          environment: 'TEST', // 'TEST' or 'PRODUCTION'
          apiVersion: 2,
          apiVersionMinor: 0,
          merchantInfo: {
            merchantId: '12345678901234567890', // Your merchant ID
            merchantName: 'TradeBitcoin',
          },
          allowedPaymentMethods: [
            {
              type: 'CARD',
              parameters: {
                allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
                allowedCardNetworks: ['VISA', 'MASTERCARD', 'AMEX', 'DISCOVER'],
              },
              tokenizationSpecification: {
                type: 'PAYMENT_GATEWAY',
                parameters: {
                  gateway: 'example', // Your payment gateway
                  gatewayMerchantId: 'exampleGatewayMerchantId',
                },
              },
            },
          ],
        },
      }],
      {
        total: {
          label: 'TradeBitcoin',
          amount: {
            currency: currency,
            value: amount.toFixed(2),
          },
        },
      }
    )

    try {
      const paymentResponse = await paymentRequest.show()
      
      // Process payment (in real implementation, this would call your backend)
      const result = await processPaymentToken(paymentResponse.details)
      
      paymentResponse.complete('success')
      
      return {
        method: 'google_pay',
        transactionId: generateTransactionId(),
        amount,
        currency,
        timestamp: new Date().toISOString(),
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Google Pay payment was cancelled')
      }
      throw error
    }
  }

  const processCreditCard = async () => {
    // Validate card details
    if (!cardNumber || !expiryDate || !cvv || !cardholderName) {
      throw new Error('Please fill in all card details')
    }

    // Basic validation
    if (!validateCardNumber(cardNumber)) {
      throw new Error('Invalid card number')
    }

    if (!validateExpiryDate(expiryDate)) {
      throw new Error('Invalid expiry date')
    }

    if (!validateCVV(cvv)) {
      throw new Error('Invalid CVV')
    }

    // Process payment (in real implementation, this would call your backend)
    const result = await processCardPayment({
      cardNumber,
      expiryDate,
      cvv,
      cardholderName,
      amount,
      currency,
    })

    return {
      method: 'credit_card',
      transactionId: generateTransactionId(),
      amount,
      currency,
      timestamp: new Date().toISOString(),
      cardType: detectCardType(cardNumber),
      last4: cardNumber.slice(-4),
    }
  }

  const processCryptoPayment = async () => {
    // In real implementation, this would integrate with a crypto payment processor
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          method: 'crypto',
          transactionId: generateTransactionId(),
          amount,
          currency,
          timestamp: new Date().toISOString(),
          cryptoCurrency: 'BTC',
          network: 'Bitcoin',
        })
      }, 2000) // Simulate processing time
    })
  }

  // Helper functions
  const validateApplePayMerchant = async (validationURL: string) => {
    // In real implementation, this would call your backend to validate the merchant
    return {
      merchantSessionIdentifier: 'merchant_session_id',
      nonce: 'nonce',
      merchantIdentifier: 'merchant_id',
      domainName: window.location.hostname,
      displayName: 'TradeBitcoin',
      initiative: 'web',
      initiativeContext: window.location.hostname,
    }
  }

  const processPaymentToken = async (token: any) => {
    // In real implementation, this would send the token to your backend
    console.log('Processing payment token:', token)
    return { success: true }
  }

  const processCardPayment = async (cardDetails: any) => {
    // In real implementation, this would call your payment processor
    console.log('Processing card payment:', cardDetails)
    return { success: true }
  }

  const validateCardNumber = (number: string) => {
    // Remove spaces and dashes
    const cleanNumber = number.replace(/[\s-]/g, '')
    
    // Check if it's a valid card number using Luhn algorithm
    let sum = 0
    let isEven = false
    
    for (let i = cleanNumber.length - 1; i >= 0; i--) {
      let digit = parseInt(cleanNumber[i])
      
      if (isEven) {
        digit *= 2
        if (digit > 9) {
          digit -= 9
        }
      }
      
      sum += digit
      isEven = !isEven
    }
    
    return sum % 10 === 0 && cleanNumber.length >= 13
  }

  const validateExpiryDate = (expiry: string) => {
    const match = expiry.match(/^(\d{2})\/(\d{2})$/)
    if (!match) return false
    
    const month = parseInt(match[1])
    const year = parseInt(match[2]) + 2000
    
    if (month < 1 || month > 12) return false
    
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() + 1
    
    if (year < currentYear || (year === currentYear && month < currentMonth)) {
      return false
    }
    
    return true
  }

  const validateCVV = (cvv: string) => {
    return /^\d{3,4}$/.test(cvv)
  }

  const detectCardType = (number: string) => {
    const cleanNumber = number.replace(/[\s-]/g, '')
    
    if (/^4/.test(cleanNumber)) return 'Visa'
    if (/^5[1-5]/.test(cleanNumber)) return 'MasterCard'
    if (/^3[47]/.test(cleanNumber)) return 'American Express'
    if (/^6(?:011|5)/.test(cleanNumber)) return 'Discover'
    
    return 'Unknown'
  }

  const generateTransactionId = () => {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(value)
  }

  const selectedPaymentMethod = paymentMethods.find(method => method.id === selectedMethod)

  return (
    <div className="space-y-6">
      {/* Payment amount */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5" />
            <span>Payment Amount</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">
              {formatCurrency(amount)}
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Secure payment processing
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Error alert */}
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-2"
            >
              <RefreshCw className="h-3 w-3" />
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Success message */}
      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            Payment processed successfully!
          </AlertDescription>
        </Alert>
      )}

      {/* Payment methods */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CreditCard className="h-5 w-5" />
            <span>Select Payment Method</span>
          </CardTitle>
          <CardDescription>
            Choose your preferred payment method
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className={`p-4 border rounded-lg cursor-pointer transition-all ${
                  selectedMethod === method.id
                    ? 'border-blue-500 bg-blue-50'
                    : method.available
                    ? 'border-gray-200 hover:border-gray-300'
                    : 'border-gray-100 bg-gray-50 cursor-not-allowed'
                }`}
                onClick={() => method.available && setSelectedMethod(method.id)}
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${
                    selectedMethod === method.id
                      ? 'bg-blue-100'
                      : 'bg-gray-100'
                  }`}>
                    {method.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium">{method.name}</h4>
                      {method.available ? (
                        <Badge variant="secondary" className="text-xs">
                          Available
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs text-gray-500">
                          Unavailable
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{method.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Payment form */}
      {selectedMethod === 'credit_card' && (
        <Card>
          <CardHeader>
            <CardTitle>Card Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="cardholderName">Cardholder Name</Label>
              <Input
                id="cardholderName"
                placeholder="John Doe"
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="cardNumber">Card Number</Label>
              <Input
                id="cardNumber"
                placeholder="1234 5678 9012 3456"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="mt-1"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input
                  id="expiryDate"
                  placeholder="MM/YY"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="cvv">CVV</Label>
                <Input
                  id="cvv"
                  placeholder="123"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Security info */}
      <Card className="bg-green-50 border-green-200">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3">
            <Shield className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-800">
                Secure Payment
              </p>
              <p className="text-xs text-green-600">
                Your payment information is encrypted and secure
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Process payment button */}
      <Button
        onClick={handlePayment}
        disabled={!selectedMethod || isProcessing || amount <= 0}
        className="w-full h-12"
        size="lg"
      >
        {isProcessing ? (
          <RefreshCw className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Lock className="h-4 w-4 mr-2" />
        )}
        {isProcessing ? 'Processing...' : `Pay ${formatCurrency(amount)}`}
      </Button>

      {/* Processing time estimate */}
      {selectedMethod && (
        <div className="text-center text-sm text-gray-600">
          <Clock className="h-4 w-4 inline mr-1" />
          Estimated processing time: {getProcessingTime(selectedMethod)}
        </div>
      )}
    </div>
  )
}

function getProcessingTime(method: string) {
  switch (method) {
    case 'apple_pay':
    case 'google_pay':
      return 'Instant'
    case 'credit_card':
      return '1-2 minutes'
    case 'crypto':
      return '5-15 minutes'
    default:
      return '2-5 minutes'
  }
}