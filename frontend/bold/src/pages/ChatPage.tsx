import { useState, useRef, useEffect } from 'react'
import type { FormEvent } from 'react'
import './ChatPage.css'

type ChatMessage = {
  id: number
  sender: 'user' | 'bot'
  text: string
}

const initialMessages: ChatMessage[] = [
  { id: 1, sender: 'bot', text: '🤖 Hello! Ask me anything.' },
]

function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [inputValue, setInputValue] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || isSending) return

    const newUserMessage: ChatMessage = {
      id: Date.now(),
      sender: 'user',
      text: trimmed,
    }

    const updatedMessages = [...messages, newUserMessage]

    setMessages(updatedMessages)
    setInputValue('')
    setIsSending(true)

    try {
      const res = await fetch('https://subrata-code--own-chatbot-chatbot-web.modal.run/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: trimmed,
          history: updatedMessages.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        }),
      })

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      const data = await res.json()

      const botReply: ChatMessage = {
        id: Date.now() + 1,
        sender: 'bot',
        text: data.reply || '⚠️ No reply received from server.',
      }

      setMessages((prev) => [...prev, botReply])
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: '⚠️ Server error. Please try again.',
        },
      ])
      console.error('Chat error:', error)
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sendMessage(inputValue)
  }

  return (
    <div className="chat-container">
      <header className="chat-header">
        <h1>AI Chatbot</h1>
      </header>

      <main className="chat-main">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`message ${message.sender === 'user' ? 'message-user' : 'message-bot'}`}
          >
            <div className="message-bubble">
              {message.text}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </main>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Type your message..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isSending}
        />
        <button type="submit" disabled={isSending || !inputValue.trim()}>
          {isSending ? 'Thinking...' : 'Send'}
        </button>
      </form>
    </div>
  )
}

export default ChatPage