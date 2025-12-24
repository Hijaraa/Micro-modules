import { AlertCircle } from 'lucide-react';

interface ErrorAlertProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorAlert({ message, onRetry }: ErrorAlertProps) {
  return (
    <div className="card p-6 border-red-500/30 bg-red-500/10">
      <div className="flex items-start space-x-4">
        <AlertCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-red-400 mb-1">Error</h3>
          <p className="text-gray-300">{message}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-4 btn-secondary text-sm"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


