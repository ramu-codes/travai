export function createAdminDemoAdapter() {
  let places = [
    { _id: 'demo-place-1', name: 'Juniper Bay', state: 'Aster Coast', status: 'Published', description: 'A fictional coastal destination with a lighthouse trail.', categories: ['Coast'], showOnHomepage: true },
    { _id: 'demo-place-2', name: 'Cedar Bluff', state: 'Fern Highlands', status: 'Draft', description: 'A fictional mountain village with ridge walks.', categories: ['Mountains'] },
  ];
  let blogs = [{ _id: 'demo-blog-1', title: 'A weekend in Juniper Bay', author: 'Demo Editorial', category: 'Guides', status: 'Draft', content: 'Walk the lighthouse trail in this sample guide.' }];
  let users = [{ _id: 'demo-traveller', name: 'Ari Example', email: 'ari@example.test', role: 'user', accountStatus: 'active', createdAt: '2025-05-12' }];
  const states = [
    { _id: 'demo-state-1', name: 'Aster Coast', status: 'Published' },
    { _id: 'demo-state-2', name: 'Fern Highlands', status: 'Draft' },
  ];
  let settings = { welcome: true, announcement: true, tour: true, demo: true, assistant: true, message: '' };
  const copy = (value) => Promise.resolve(structuredClone(value));
  const add = (list, record) => { list.push({ ...structuredClone(record), _id: crypto.randomUUID() }); return copy(list.at(-1)); };
  const edit = (list, id, changes) => {
    const entry = list.find((row) => row._id === id);
    if (!entry) return Promise.reject(new Error('This sample record no longer exists.'));
    Object.assign(entry, structuredClone(changes));
    return copy(entry);
  };
  return {
    stats: () => copy({ users: users.length, blogs: blogs.length, places: places.length, trips: 0,
      states: states.length,
      publishedPlaces: places.filter((place) => place.status === 'Published').length,
      draftPlaces: places.filter((place) => place.status === 'Draft').length }),
    health: () => copy({ status: 'demo' }),
    destinations: () => copy(places),
    createDestination: (record) => add(places, record),
    updateDestination: (id, changes) => edit(places, id, changes),
    deleteDestination: (id) => { places = places.filter((row) => row._id !== id); },
    blogs: () => copy(blogs),
    createBlog: (record) => add(blogs, record),
    updateBlog: (id, changes) => edit(blogs, id, changes),
    deleteBlog: (id) => { blogs = blogs.filter((row) => row._id !== id); },
    users: () => copy(users),
    setRole: (id, role) => edit(users, id, { role }),
    setAccountStatus: (id, accountStatus) => edit(users, id, { accountStatus }),
    deleteUser: (id) => { users = users.filter((row) => row._id !== id); },
    states: () => copy(states.map((state) => ({ ...state, places: places.filter((place) => place.state === state.name).length }))),
    saveState: (id, values) => id ? edit(states, id, values) : add(states, values),
    experience: () => copy(settings),
    updateExperience: (changes) => { settings = { ...settings, ...changes }; return copy(settings); },
  };
}
