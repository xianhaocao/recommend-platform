import { useQuery, gql } from '@apollo/client'
import './App.css'

interface User {
  id: number;
  username: string;
  email: string;
}

interface GetUsersData {
  users: User[];
}

const GET_USERS = gql`
  query GetUsers {
    users {
      id
      username
      email
    }
  }
`

function App() {
  const { loading, error, data } = useQuery<GetUsersData>(GET_USERS)

  if (loading) return <p>Loading...</p>
  if (error) return <p>Error: {error.message}</p>
  if (!data) return <p>No data available</p>

  return (
    <div className="App">
      <h1>Users</h1>
      <ul>
        {data.users.map((user) => (
          <li key={user.id}>
            <h2>{user.username}</h2>
            <p>Email: {user.email}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App
