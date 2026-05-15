import './CommentSelector.css';

export default function CommentSelector({ comments, selected, loading, onSelect }) {
  if (loading) {
    return (
      <>
        <div className="comment-selector">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="comment-skeleton" />
          ))}
        </div>
        <p className="comment-ai-loading">✨ AI is crafting your comments...</p>
      </>
    );
  }

  if (!comments || comments.length === 0) {
    return <p className="comment-empty">No comment options available.</p>;
  }

  return (
    <div className="comment-selector">
      {comments.map((comment, idx) => (
        <button
          key={idx}
          className={`comment-option${selected === comment ? ' selected' : ''}`}
          onClick={() => onSelect(comment)}
        >
          {comment}
        </button>
      ))}
    </div>
  );
}
