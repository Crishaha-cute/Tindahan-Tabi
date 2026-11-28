import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Bot, MessageCircle, RotateCcw, Send, X } from 'lucide-react'
import { apiProblem, askChatbot, type ChatbotLink } from '../api/ledger'
import './tindahan-chatbot.css'

type ChatMessage = {
  id: string
  role: 'user' | 'bot'
  text: string
  links?: ChatbotLink[]
  suggestions?: string[]
}

const INITIAL_SUGGESTIONS = [
  'How much is total utang?',
  'Which products are low on stock?',
  'How do I add a customer?',
  'How do I record an utang?',
]

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome',
    role: 'bot',
    text: "Kumusta! I'm your **Tindahan Tabi Assistant**. Ask me anything about **Tindahan Tabi** or your store (utang, payments, customers, products, low stock, or reports).",
    suggestions: INITIAL_SUGGESTIONS,
  }
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, lineIndex) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g)
    return (
      <span key={lineIndex} className="tt-chatbot__line">
        {parts.map((part, partIndex) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={partIndex}>{part.slice(2, -2)}</strong>
          }
          return <span key={partIndex}>{part}</span>
        })}
      </span>
    )
  })
}

export default function TindahanChatbot() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()])
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, open, sending])

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60)
      return () => window.clearTimeout(timer)
    }
  }, [open])

  async function sendMessage(rawText: string) {
    const text = rawText.trim()
    if (!text || sending) return

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setSending(true)

    try {
      const response = await askChatbot(text)
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'bot',
        text: response.reply,
        links: response.links,
        suggestions: response.suggestions,
      }
      setMessages((prev) => [...prev, botMsg])
    } catch (error) {
      const problem = apiProblem(error)
      if (problem.unauthenticated) {
        navigate('/login', { replace: true })
        return
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'bot',
          text: problem.message || 'Sorry, I could not reach the Tindahan Tabi assistant right now. Please try again.',
        },
      ])
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  function handleReset() {
    setMessages([createWelcomeMessage()])
    setInput('')
    inputRef.current?.focus()
  }

  return (
    <div className="tt-chatbot">
      {open && (
        <section
          className="tt-chatbot__panel"
          role="dialog"
          aria-label="Tindahan Tabi Assistant"
        >
          <header className="tt-chatbot__header">
            <div className="tt-chatbot__title">
              <span className="tt-chatbot__badge" aria-hidden="true">
                <Bot size={18} />
              </span>
              <div>
                <strong>Tindahan Tabi Assistant</strong>
                <span>Store &amp; app questions only</span>
              </div>
            </div>
            <div className="tt-chatbot__header-actions">
              <button
                type="button"
                className="tt-chatbot__icon-btn"
                onClick={handleReset}
                aria-label="Reset chat"
                title="Reset chat"
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="tt-chatbot__icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                title="Close chat"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="tt-chatbot__messages" ref={listRef}>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`tt-chatbot__msg tt-chatbot__msg--${msg.role}`}
              >
                <div className="tt-chatbot__bubble">
                  {renderFormattedText(msg.text)}
                </div>

                {msg.links && msg.links.length > 0 && (
                  <div className="tt-chatbot__links">
                    {msg.links.map((link) => (
                      <button
                        key={link.to + link.label}
                        type="button"
                        className="tt-chatbot__link-btn"
                        onClick={() => {
                          navigate(link.to)
                          setOpen(false)
                        }}
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="tt-chatbot__suggestions">
                    {msg.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="tt-chatbot__chip"
                        onClick={() => void sendMessage(suggestion)}
                        disabled={sending}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="tt-chatbot__msg tt-chatbot__msg--bot">
                <div className="tt-chatbot__bubble tt-chatbot__bubble--typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>

          <form className="tt-chatbot__form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about Tindahan Tabi..."
              maxLength={500}
              disabled={sending}
              aria-label="Ask a question about Tindahan Tabi"
            />
            <button
              type="submit"
              className="tt-chatbot__send"
              disabled={sending || !input.trim()}
              aria-label="Send message"
            >
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="tt-chatbot__launcher"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Tindahan Tabi Assistant' : 'Open Tindahan Tabi Assistant'}
        title="Tindahan Tabi Assistant"
      >
        {open ? <X size={22} aria-hidden="true" /> : <MessageCircle size={22} aria-hidden="true" />}
      </button>
    </div>
  )
}
