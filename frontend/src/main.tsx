import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ApolloClient, InMemoryCache, HttpLink, ApolloProvider } from '@apollo/client'
import './index.css'
import App from './App.tsx'

const httpLink = new HttpLink({
  uri: 'http://localhost:3000/graphql',
})

const client = new ApolloClient({
  cache: new InMemoryCache(),
  link: httpLink,
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApolloProvider client={client}>
      <App />
    </ApolloProvider>
  </StrictMode>,
)
