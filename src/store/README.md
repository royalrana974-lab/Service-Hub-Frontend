# Redux Toolkit Setup

This project uses Redux Toolkit for state management.

## Store Structure

- **authSlice**: Manages authentication token and authentication state
- **userSlice**: Manages user profile data

## Usage Example

```typescript
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setToken, clearToken } from '@/store/slices/authSlice';
import { setUser, updateUser } from '@/store/slices/userSlice';

function MyComponent() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.user.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const handleLogin = async () => {
    // After successful login
    dispatch(setToken('your-token-here'));
    dispatch(setUser({ email: 'user@example.com', role: 'customer' }));
  };

  const handleLogout = () => {
    dispatch(clearToken());
    dispatch(clearUser());
  };

  return (
    <div>
      {isAuthenticated ? (
        <p>Welcome, {user?.email}</p>
      ) : (
        <p>Please login</p>
      )}
    </div>
  );
}
```

## State Persistence

The store is configured with `redux-persist` to automatically sync with localStorage. The auth and user slices are persisted automatically.

## Migration from localStorage

The store initializes from localStorage on app load, so existing localStorage data will be automatically loaded into Redux. You can gradually migrate components to use Redux instead of directly accessing localStorage.
