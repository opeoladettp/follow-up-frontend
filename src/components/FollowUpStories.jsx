import { useState, useEffect } from 'react'
import { Clock, Calendar, ExternalLink, FileText, Loader2, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'
import { api } from '../services/api'

export default function FollowUpStories({ user, onSelectStory, onOpenEditor }) {
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [generatingReport, setGeneratingReport] = useState(null)
  const [unfollowing, setUnfollowing] = useState(null)

  useEffect(() => {
    loadFollowedStories()
  }, [])

  const loadFollowedStories = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await api.getFollowedStories()
      setStories(data.stories || [])
    } catch (err) {
      setError('Failed to load followed stories')
    } finally {
      setLoading(false)
    }
  }

  const handleUnfollow = async (storyId) => {
    setUnfollowing(storyId)
    try {
      await api.unfollowStory(storyId)
      setStories(prev => prev.filter(s => (s.id || s._id) !== storyId))
    } catch (err) {
      setError('Failed to unfollow story')
    } finally {
      setUnfollowing(null)
    }
  }

  const handleGenerateReport = async (story) => {
    const storyId = story.id || story._id
    setGeneratingReport(storyId)
    try {
      const developments = story.context?.developments || story.developments || []
      const developmentSummary = developments
        .map(d => d.content || d.summary || '')
        .filter(Boolean)
        .join('\n')
      const query = `Follow-up report on: ${story.title}${developmentSummary ? '\n\nDevelopments:\n' + developmentSummary : ''}`
      const result = await api.searchAndGenerateStory(query, user?.name || '')
      if (onOpenEditor) {
        const headline = {
          id: `followup-${storyId}-${Date.now()}`,
          title: result.title || story.title,
          description: result.description || result.report || '',
          url: result.url || '',
          source: 'followup',
          report: result.report || result.script || '',
          reactions: result.reactions || [],
        }
        onOpenEditor(headline)
      }
    } catch (err) {
      setError('Failed to generate report')
    } finally {
      setGeneratingReport(null)
    }
  }

  const statusBadge = (status) => {
    if (status === 'resolved') return 'bg-gray-100 text-gray-700'
    return 'bg-green-100 text-green-700'
  }

  const typeBadge = (type) => {
    if (type === 'breaking') return 'bg-red-100 text-red-700'
    return 'bg-blue-100 text-blue-700'
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Followed Stories</h2>
        </div>
        <button
          onClick={loadFollowedStories}
          disabled={loading}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 disabled:opacity-50"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-32 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : stories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Clock className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">No followed stories yet</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
            Follow a story from the Headlines or Stories list to track its developments here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {stories.map(story => {
            const storyId = story.id || story._id
            const developments = story.context?.developments || story.developments || []
            const isGenerating = generatingReport === storyId
            const isUnfollowing = unfollowing === storyId

            return (
              <div key={storyId} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                {/* Card header */}
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded ${statusBadge(story.status)}`}>
                          {story.status === 'resolved' ? 'Resolved' : 'Active'}
                        </span>
                        {story.followed_at && (
                          <span className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Followed {format(new Date(story.followed_at), 'MMM d, yyyy')}
                          </span>
                        )}
                        {developments.length > 0 && (
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            {developments.length} update{developments.length !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-snug">
                        {story.title || story.headline}
                      </h3>
                      {story.topic && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{story.topic}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => onSelectStory && onSelectStory(story)}
                        className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={() => handleUnfollow(storyId)}
                        disabled={isUnfollowing}
                        className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
                      >
                        {isUnfollowing ? 'Unfollowing...' : 'Unfollow'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Developments */}
                {developments.length > 0 && (
                  <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                      Recent Developments
                    </h4>
                    <div className="space-y-3">
                      {developments.slice(0, 3).map((dev, index) => (
                        <div
                          key={dev.id || index}
                          className="relative pl-5 pb-3 border-l-2 border-gray-200 dark:border-gray-600 last:border-l-0 last:pb-0"
                        >
                          <div className="absolute left-0 top-1 -translate-x-1/2 w-2.5 h-2.5 bg-brand-primary rounded-full border-2 border-white dark:border-gray-800" />
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${typeBadge(dev.type)}`}>
                              {dev.type || 'Update'}
                            </span>
                            {dev.timestamp && (
                              <span className="text-xs text-gray-400 dark:text-gray-500">
                                {format(new Date(dev.timestamp), 'MMM d, h:mm a')}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{dev.content || dev.summary}</p>
                          {dev.source?.url && (
                            <a
                              href={dev.source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-brand-primary hover:underline mt-1"
                            >
                              View source <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))}
                      {developments.length > 3 && (
                        <p className="text-xs text-gray-400 dark:text-gray-500 pl-5">
                          +{developments.length - 3} more development{developments.length - 3 !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="px-5 py-3 bg-gray-50 dark:bg-gray-900/50 flex items-center justify-between">
                  {story.last_checked_at ? (
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                      Last checked {format(new Date(story.last_checked_at), 'MMM d, h:mm a')}
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    onClick={() => handleGenerateReport(story)}
                    disabled={isGenerating}
                    className="flex items-center gap-2 px-4 py-2 bg-brand-primary text-white text-sm font-medium rounded-lg hover:bg-brand-primary-dark transition-colors disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        Generate Follow-up Report
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
