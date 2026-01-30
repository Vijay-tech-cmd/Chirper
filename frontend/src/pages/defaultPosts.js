export const defaultPosts = [
  {
    _id: '1',
    username: 'Alice',
    createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    content: "Excited to join Chirper! #FirstPost",
    likes: ["user2"],
    comments: []
  },
  {
    _id: '2',
    username: 'Bob',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    content: "Anyone going to the TechFest 2025? Let's meet up!",
    likes: ["user1", "user3"],
    comments: []
  },
  {
    _id: '3',
    username: 'Charlie',
    createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    content: "Loving the new campus cafe ☕️ #ChillVibes",
    likes: [],
    comments: []
  },
  {
    _id: '4',
    username: 'Diana',
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    content: "Just finished a group project! Proud of my team 💪",
    likes: ["user2"],
    comments: []
  },
  {
    _id: '5',
    username: 'Eve',
    createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    content: "Looking for study buddies for finals. DM me!",
    likes: [],
    comments: []
  }
]; 