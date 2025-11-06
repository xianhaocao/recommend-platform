import { useState, useEffect } from 'react';
import { useQuery, gql, useMutation } from '@apollo/client';

interface Post {
  id: number;
  title: string;
  content: string;
  likes: number;
  author: { username: string };
}

interface User {
  id: number;
  username: string;
}

const GET_USERS = gql`
  query GetUsers {
    users {
      id
      username
    }
  }
`;

const GET_POSTS = gql`
  query GetPosts {
    posts {
      id
      title
      content
      likes
      author {
        username
      }
    }
  }
`;

const RECORD_BEHAVIOR = gql`
  mutation RecordBehavior($userId: Int!, $postId: Int!, $behaviorType: String!) {
    recordBehavior(userId: $userId, postId: $postId, behaviorType: $behaviorType) {
      id
      userId
      postId
      behaviorType
      score
      timestamp
    }
  }
`;

const RECOMMEND_FOR_USER = gql`
  query RecommendForUser($userId: Int!, $topN: Int, $type: String, $diversity: Int) {
    recommendForUser(userId: $userId, topN: $topN, type: $type, diversity: $diversity) {
      id
      title
      content
      likes
      author {
        username
      }
    }
  }
`;

const Recommendation = () => {
  const { data: usersData } = useQuery(GET_USERS);
  const { data: postsData } = useQuery(GET_POSTS);
  const [recordBehavior] = useMutation(RECORD_BEHAVIOR);
  const [selectedUserId, setSelectedUserId] = useState<number>(1);
  const [recommendationType, setRecommendationType] = useState<string>('hybrid');
  const [diversity, setDiversity] = useState<number>(50);
  const [topN, setTopN] = useState<number>(10);
  const [recommendations, setRecommendations] = useState<Post[]>([]);

  const { loading, error, refetch } = useQuery(RECOMMEND_FOR_USER, {
    variables: { userId: selectedUserId, topN, type: recommendationType, diversity },
    onCompleted: (data) => {
      setRecommendations(data.recommendForUser);
    },
  });

  const handleBehavior = (postId: number, behaviorType: string) => {
    recordBehavior({ variables: { userId: selectedUserId, postId, behaviorType } })
      .then(() => {
        console.log('Behavior recorded successfully');
        refetch(); // 重新获取推荐
      })
      .catch((error) => {
        console.error('Error recording behavior:', error);
      });
  };

  const handleGetRecommendations = () => {
    refetch();
  };

  return (
    <div className="recommendation-app">
      <h1>个性化推荐系统</h1>

      <div className="control-panel">
        <div>
          <label>选择用户: </label>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(parseInt(e.target.value))}
          >
            {usersData?.users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.username}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>推荐类型: </label>
          <select
            value={recommendationType}
            onChange={(e) => setRecommendationType(e.target.value)}
          >
            <option value="hybrid">混合推荐</option>
            <option value="itemcf">ItemCF</option>
            <option value="content">内容推荐</option>
            <option value="diverse">多样性推荐</option>
          </select>
        </div>

        <div>
          <label>多样性 (0-100): </label>
          <input
            type="range"
            min="0"
            max="100"
            value={diversity}
            onChange={(e) => setDiversity(parseInt(e.target.value))}
          />
          <span>{diversity}</span>
        </div>

        <div>
          <label>推荐数量: </label>
          <input
            type="number"
            min="1"
            max="20"
            value={topN}
            onChange={(e) => setTopN(parseInt(e.target.value))}
          />
        </div>

        <button onClick={handleGetRecommendations} disabled={loading}>
          {loading ? '加载中...' : '获取推荐'}
        </button>
      </div>

      {error && <p className="error">错误: {error.message}</p>}

      <div className="recommendations">
        <h2>推荐结果</h2>
        {recommendations.length > 0 ? (
          <div className="post-list">
            {recommendations.map((post) => (
              <div key={post.id} className="post-card">
                <h3>{post.title}</h3>
                <p className="author">作者: {post.author.username}</p>
                <p className="content">{post.content.substring(0, 100)}...</p>
                <div className="post-stats">
                  <span>点赞: {post.likes}</span>
                </div>
                <div className="behavior-buttons">
                  <button onClick={() => handleBehavior(post.id, 'like')}>
                    点赞
                  </button>
                  <button onClick={() => handleBehavior(post.id, 'comment')}>
                    评论
                  </button>
                  <button onClick={() => handleBehavior(post.id, 'view')}>
                    浏览
                  </button>
                  <button onClick={() => handleBehavior(post.id, 'share')}>
                    分享
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>暂无推荐</p>
        )}
      </div>

      <div className="all-posts">
        <h2>所有帖子</h2>
        {postsData?.posts.map((post) => (
          <div key={post.id} className="post-card">
            <h3>{post.title}</h3>
            <p className="author">作者: {post.author.username}</p>
            <p className="content">{post.content.substring(0, 100)}...</p>
            <div className="post-stats">
              <span>点赞: {post.likes}</span>
            </div>
            <div className="behavior-buttons">
              <button onClick={() => handleBehavior(post.id, 'like')}>
                点赞
              </button>
              <button onClick={() => handleBehavior(post.id, 'comment')}>
                评论
              </button>
              <button onClick={() => handleBehavior(post.id, 'view')}>
                浏览
              </button>
              <button onClick={() => handleBehavior(post.id, 'share')}>
                分享
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Recommendation;