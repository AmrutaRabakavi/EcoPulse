import { useEffect, useState } from 'react';
import {
  Sparkles,
  Camera,
  Upload,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  X,
  Leaf,
  ShieldCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  fetchTodayChallenge,
  fetchChallengeHistory,
  completeChallenge,
} from '../api/challengeApi';

/**
 * Resize and compress uploaded image to JPEG data URL (max 800px wide)
 */
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxWidth = 800;
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.75);
        resolve(compressed);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function ChallengesPage() {
  const [challenge, setChallenge] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [proofImage, setProofImage] = useState(null);
  const [proofNote, setProofNote] = useState('');

  const loadChallenges = async () => {
    try {
      setLoading(true);
      setError('');

      const [todayResult, historyResult] = await Promise.all([
        fetchTodayChallenge(),
        fetchChallengeHistory(),
      ]);

      setChallenge(todayResult.challenge);
      setHistory(historyResult.challenges || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load sustainability challenges.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChallenges();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccessMsg('');

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WEBP).');
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      setProofImage(compressed);
    } catch (err) {
      setError(err.message || 'Could not process the selected photo.');
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!challenge || completing) return;

    if (!proofImage) {
      setError('Please upload a photo of your completed activity before submitting.');
      return;
    }

    try {
      setCompleting(true);
      setError('');
      setSuccessMsg('');

      const result = await completeChallenge(challenge._id, {
        proofImage,
        proofNote,
      });

      setChallenge(result.challenge);
      setSuccessMsg(result.message || 'Activity verified!');

      if (result.verified) {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
        });
      }

      const historyResult = await fetchChallengeHistory();
      setHistory(historyResult.challenges || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Photo verification failed. Please upload a clearer photo of the activity.'
      );
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-slate-500 text-sm">
        Loading today’s sustainability challenge...
      </div>
    );
  }

  if (error && !challenge) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-rose-600 text-sm">{error}</p>
        <button
          onClick={loadChallenges}
          className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-slate-500 text-sm">
        No challenge available today.
      </div>
    );
  }

  const completed = challenge.status === 'COMPLETED';
  const pendingVerification = challenge.status === 'PENDING_VERIFICATION';

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Admin-Verified Daily Eco-Action</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Today&apos;s Sustainability Challenge
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Complete today&apos;s green action and upload a photo as proof. An admin will verify your submission before EcoPoints are awarded.
          </p>
        </div>
      </div>

      {/* Today's Challenge Card */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full uppercase tracking-wider">
            {challenge.category}
          </span>
          <div className="flex items-center space-x-2 text-xs font-bold">
            <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
              +{challenge.points} EcoPoints
            </span>
            <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full">
              {challenge.difficulty} &bull; {challenge.duration} min
            </span>
          </div>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{challenge.title}</h2>
          <p className="text-slate-600 text-sm mt-2 leading-relaxed">{challenge.description}</p>
          <div className="mt-3 inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
            <Leaf className="w-3.5 h-3.5 text-emerald-600" />
            <span>Estimated CO₂ reduction: {challenge.estimatedCO2Reduction} kg CO₂e</span>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {completed ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Challenge Verified &amp; Completed (+{challenge.points} EcoPoints)</span>
            </div>
            {challenge.verificationReason && (
              <p className="text-xs text-emerald-700">{challenge.verificationReason}</p>
            )}
            {challenge.proofImage && (
              <img
                src={challenge.proofImage}
                alt="Verified activity proof"
                className="w-48 h-32 object-cover rounded-xl border border-emerald-200 shadow-sm"
              />
            )}
          </div>
        ) : pendingVerification ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center space-x-2 text-amber-800 font-bold text-sm">
              <Clock className="w-5 h-5 text-amber-600" />
              <span>Photo Submitted &mdash; Pending Review</span>
            </div>
            <p className="text-xs text-amber-700">
              {challenge.verificationReason || 'Your activity photo has been saved and is awaiting admin verification. EcoPoints will be credited once approved.'}
            </p>
            {challenge.proofImage && (
              <img
                src={challenge.proofImage}
                alt="Submitted proof"
                className="w-48 h-32 object-cover rounded-xl border border-amber-200 shadow-sm"
              />
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitProof} className="pt-4 border-t border-slate-100 space-y-4">
            {challenge.verificationStatus === 'REJECTED' && challenge.verificationReason && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Previous photo rejected by admin: </span>
                  <span>{challenge.verificationReason}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Upload Activity Photo Proof *
              </label>

              {!proofImage ? (
                <label className="flex flex-col items-center justify-center w-full h-44 border-2 border-dashed border-slate-300 hover:border-emerald-400 rounded-2xl bg-slate-50 hover:bg-emerald-50/40 cursor-pointer transition p-4 text-center">
                  <Camera className="w-8 h-8 text-emerald-600 mb-2" />
                  <span className="text-xs font-bold text-slate-700">
                    Click to take or upload a photo of your activity
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">
                    JPG, PNG or WEBP &bull; Reviewed by an EcoPulse Admin
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative inline-block">
                  <img
                    src={proofImage}
                    alt="Activity proof preview"
                    className="w-full max-w-xs h-48 object-cover rounded-2xl border border-slate-200 shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setProofImage(null)}
                    title="Remove photo"
                    className="absolute top-2 right-2 p-1.5 bg-slate-900/75 hover:bg-rose-600 text-white rounded-full transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Short Note (Optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                placeholder="e.g., Used my reusable bottle at the IT Block water station"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
              />
            </div>

            <button
              type="submit"
              disabled={completing || !proofImage}
              className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition shadow-sm ${
                completing || !proofImage
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95'
              }`}
            >
              {completing ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {completing
                  ? 'Submitting Photo...'
                  : 'Submit Photo for Admin Review'}
              </span>
            </button>
          </form>
        )}
      </section>

      {/* Challenge History */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Challenge History</h2>

        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No previous challenges yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.map((item) => (
              <article
                key={item._id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {item.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.status === 'PENDING_VERIFICATION'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
                  <p className="text-xs text-slate-500">
                    {item.points} EcoPoints &bull; {item.difficulty} &bull;{' '}
                    {new Date(item.date).toLocaleDateString()}
                  </p>
                  {item.verificationReason && (
                    <p className="text-[11px] text-slate-500 italic">
                      {item.verificationReason}
                    </p>
                  )}
                </div>

                {item.proofImage && (
                  <img
                    src={item.proofImage}
                    alt="Proof"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default ChallengesPage;
