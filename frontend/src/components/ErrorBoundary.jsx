import { Component } from 'react';
import { Alert, Button } from '@mui/material';

// Bắt lỗi hiển thị để không bị trắng trang.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Alert severity="error" action={<Button onClick={() => window.location.reload()}>Tải lại</Button>}>
        Trang gặp lỗi khi hiển thị: {this.state.error.message}
      </Alert>
    );
  }
}
