import React, { useState, useEffect, useRef } from 'react';
import { runChat } from './services/geminiService';
import { Message, Role } from './types';
import Header from './components/Header';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import LoadingIndicator from './components/LoadingIndicator';

const CHAT_HISTORY_KEY = 'vivaMulherAmapaChatHistory';
const USER_NAME_KEY = 'vivaMulherAmapaUserName';

const initialMessage: Message = {
  role: Role.MODEL,
  text: "Olá! Sou a assistente virtual Viva Mulher Amapá. Estou aqui para oferecer apoio e informações. Para que nossa conversa seja mais acolhedora, como você gostaria de ser chamada?",
};

const App: React.FC = () => {
  const [userName, setUserName] = useState<string | null>(() => {
    try {
      return localStorage.getItem(USER_NAME_KEY);
    } catch (e) {
      console.error("Falha ao carregar o nome do usuário do localStorage", e);
      return null;
    }
  });

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_HISTORY_KEY);
      // Only load messages if a user name is also saved, ensuring context
      if (saved && localStorage.getItem(USER_NAME_KEY)) {
        const parsedMessages = JSON.parse(saved);
        if (Array.isArray(parsedMessages) && parsedMessages.length > 0) {
          return parsedMessages;
        }
      }
    } catch (e) {
      console.error("Falha ao carregar o histórico de mensagens do localStorage", e);
    }
    return [initialMessage];
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages));
      if (userName) {
        localStorage.setItem(USER_NAME_KEY, userName);
      } else {
        localStorage.removeItem(USER_NAME_KEY);
      }
    } catch (e) {
      console.error("Falha ao salvar o estado no localStorage", e);
    }
  }, [messages, userName]);

  const handleSendMessage = async (userInput: string) => {
    setError(null);
    const newUserMessage: Message = { role: Role.USER, text: userInput };
    const currentMessages = [...messages, newUserMessage];
    setMessages(currentMessages);

    // Handle the first interaction to get the user's name
    if (!userName) {
        const name = userInput.trim();
        setUserName(name);
        
        const welcomeMessage: Message = {
            role: Role.MODEL,
            text: `É um prazer conversar com você, ${name}. Sinta-se segura e à vontade para perguntar o que precisar. Como posso te ajudar hoje?`
        };
        
        setIsLoading(true);
        setTimeout(() => {
             setMessages(prev => [...prev, welcomeMessage]);
             setIsLoading(false);
        }, 800);
        return;
    }

    // Handle subsequent chat interactions
    setIsLoading(true);
    try {
      const historyForApi = currentMessages.slice(0, -1);
      const botResponseText = await runChat(historyForApi, userInput, userName);
      const newBotMessage: Message = { role: Role.MODEL, text: botResponseText };
      setMessages(prev => [...prev, newBotMessage]);
    } catch (err) {
      const errorMessage = 'Ocorreu um erro ao comunicar com a assistente. Por favor, tente novamente.';
      setError(errorMessage);
       setMessages(prev => [...prev, { role: Role.MODEL, text: errorMessage }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans">
      <Header />
      <main className="flex-grow overflow-y-auto p-4">
        <div className="max-w-4xl mx-auto flex flex-col">
          {messages.map((msg, index) => (
            <ChatMessage key={index} message={msg} />
          ))}
          {isLoading && <LoadingIndicator />}
          <div ref={chatEndRef} />
        </div>
      </main>
      <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
    </div>
  );
};

export default App;
