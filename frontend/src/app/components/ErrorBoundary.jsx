import React, { Component } from 'react';
import { useI18n } from '../providers/I18nProvider';

class ErrorBoundaryComponent extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center p-8 max-w-2xl">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">{this.props.t("common.pageErrorTitle")}</h1>
            <p className="text-gray-600 mb-4">{this.props.t("common.pageErrorDescription")}</p>
            
            {import.meta.env.DEV && this.state.error && (
              <div className="bg-red-50 p-4 rounded-lg mb-4 text-left">
                <p className="font-semibold text-red-900 mb-2">{this.props.t("common.errorDetails")}:</p>
                <p className="text-red-800 text-sm break-all">{this.state.error.toString()}</p>
                {this.state.errorInfo && (
                  <pre className="text-red-800 text-xs mt-2 overflow-auto">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </div>
            )}
            
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              {this.props.t("common.reloadPage")}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function ErrorBoundary({ children }) {
  const { t } = useI18n();
  return <ErrorBoundaryComponent t={t}>{children}</ErrorBoundaryComponent>;
}
