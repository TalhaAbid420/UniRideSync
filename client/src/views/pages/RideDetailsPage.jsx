import { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Share2, MapPin, Clock, Calendar, Users,
  Star, Car, ShieldCheck, XCircle, ChevronRight, MessageSquare
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ParticipantRow from '../components/ParticipantRow';
import { useRideDetail } from '../../controllers/useRides';
import { useAuth } from '../../controllers/useAuth';
import { getMessages, sendMessage } from '../../services/messageService';
import { cancelRide } from '../../services/rideService';

function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-4 flex flex-col gap-2 shadow-sm">
      <div className="text-slate-400">{icon}</div>
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</p>
      <p className="text-xl font-extrabold text-[#0A1F44]">{value}</p>
    </div>
  );
}

function AvatarPlaceholder({ name }) {
  const initials = name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
  return (
    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#0A1F44] flex items-center justify-center text-white text-xl font-extrabold shadow-lg">
      {initials}
    </div>
  );
}

export default function RideDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const rideId = id;
  const { ride, loading, error, accept, decline, actionLoading } = useRideDetail(rideId);
  const { user: currentUser } = useAuth();

  const [chatMessages, setChatMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const chatEndRef = useRef(null);

  const canChat = currentUser && (currentUser.id === ride?.driver?.id || ride?.participants?.some(p => p.user.id === currentUser.id));
  const isDriver = currentUser && currentUser.id === ride?.driver?.id;

  useEffect(() => {
    if (!rideId || !canChat) return;
    setChatLoading(true);
    getMessages(rideId)
      .then((data) => {
        const msgs = (data.messages || []).map((m) => ({
          id: m._id,
          senderId: typeof m.senderId === 'object' ? m.senderId._id : m.senderId,
          senderName: typeof m.senderId === 'object' ? m.senderId.name : 'Unknown',
          text: m.text,
          timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }));
        setChatMessages(msgs);
      })
      .catch(() => {})
      .finally(() => setChatLoading(false));
  }, [rideId, canChat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || chatSending) return;
    const text = newMsg;
    setNewMsg('');
    setChatSending(true);
    try {
      const sent = await sendMessage(rideId, text);
      const m = sent._id ? sent : sent.data || sent;
      setChatMessages((prev) => [
        ...prev,
        {
          id: m._id || Date.now(),
          senderId: currentUser?.id,
          senderName: currentUser?.name || 'You',
          text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setNewMsg(text);
    } finally {
      setChatSending(false);
    }
  };

  const handleCancelRide = async () => {
    if (!confirm('Are you sure you want to cancel this ride?')) return;
    setCancelLoading(true);
    try {
      await cancelRide(rideId);
      window.location.reload();
    } catch {
      setCancelLoading(false);
    }
  };

  const formatDeparture = (dt) => {
    if (!dt) return '';
    const d = new Date(dt);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dt) => {
    if (!dt) return '';
    const d = new Date(dt);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const statusStyles = {
    open: 'bg-blue-50 text-[#2563EB] border border-blue-100',
    active: 'bg-blue-50 text-[#2563EB] border border-blue-100',
    full: 'bg-teal-50 text-[#14B8A6] border border-teal-100',
    completed: 'bg-slate-100 text-slate-600 border border-slate-200',
    cancelled: 'bg-red-50 text-red-600 border border-red-100',
    closed: 'bg-slate-100 text-slate-600 border border-slate-200',
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#2563EB]/20 border-t-[#2563EB] rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (error || !ride) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-center px-6">
          <div>
            <h2 className="text-xl font-bold text-[#0A1F44] mb-2">Ride not found</h2>
            <p className="text-slate-500 text-sm mb-6">{error || 'This ride does not exist.'}</p>
            <Link to="/dashboard" className="text-[#2563EB] font-semibold hover:underline">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allParticipants = [
    ...(ride.participants || []),
    ...(ride.pendingRequests || []),
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
          <Link to="/my-rides" className="hover:text-[#2563EB] font-medium transition-colors">MY RIDES</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-800 font-semibold">RIDE DETAILS</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <Link to="/my-rides" className="flex items-center gap-1.5 text-slate-500 text-sm mb-2 hover:text-[#2563EB] transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#0A1F44]">
              {ride.title || `${ride.origin} to ${ride.destination}`}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className={`flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-full capitalize ${statusStyles[ride.status] || statusStyles.open}`}>
              <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span>
              {ride.status}
            </span>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="rounded-2xl h-64 relative overflow-hidden border border-slate-100 shadow-sm bg-slate-950">
              <img 
                src="/uni-0.jpg" 
                alt="Interactive Map Route" 
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-blue-900/35 via-teal-900/25 to-slate-900/50"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center z-10">
                  <MapPin className="w-10 h-10 text-[#38BDF8] mx-auto mb-2 animate-bounce" />
                  <p className="text-sm font-bold text-white uppercase tracking-wider">Route Map Visualization</p>
                </div>
              </div>
              <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm rounded-xl p-4 flex items-center justify-between shadow">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#0A1F44]">
                    <div className="w-3 h-3 rounded-full bg-[#2563EB] border-2 border-white shadow"></div>
                    {ride.origin}
                  </div>
                  <div className="flex items-center gap-2 text-sm font-medium text-[#0A1F44]">
                    <MapPin className="w-3 h-3 text-red-500" />
                    {ride.destination}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <InfoCard icon={<Clock className="w-4 h-4" />} label="Departure" value={formatDeparture(ride.departureTime)} />
              <InfoCard icon={<Calendar className="w-4 h-4" />} label="Date" value={formatDate(ride.departureTime)} />
              <InfoCard icon={<Users className="w-4 h-4" />} label="Seats" value={`${ride.seatsAvailable} Left`} />
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-[#0A1F44]">Ride Participants</h2>
                {ride.pendingRequests?.length > 0 && (
                  <span className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 px-3 py-1 rounded-full">
                    {ride.pendingRequests.length} Pending Request{ride.pendingRequests.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-3">
                {ride.pendingRequests?.map((p) => (
                  <ParticipantRow
                    key={p.id}
                    participant={p}
                    onAccept={accept}
                    onDecline={decline}
                    loading={actionLoading}
                  />
                ))}
                {ride.participants?.map((p) => (
                  <ParticipantRow
                    key={p.id}
                    participant={p}
                    loading={actionLoading}
                  />
                ))}
                {allParticipants.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-4">No participants yet.</p>
                )}
              </div>
            </div>

            {canChat && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mt-6">
                <h2 className="text-lg font-bold text-[#0A1F44] mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#2563EB]" />
                  Pickup Coordination Chat
                </h2>
                <div className="border border-slate-100 rounded-xl p-4 bg-slate-50 flex flex-col h-72">
                  <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
                    {chatLoading ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="w-5 h-5 border-2 border-[#2563EB]/20 border-t-[#2563EB] rounded-full animate-spin"></div>
                      </div>
                    ) : chatMessages.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8">No messages yet. Start the conversation!</p>
                    ) : (
                      chatMessages.map((msg) => {
                        const isMe = currentUser && msg.senderId === currentUser.id;
                        return (
                          <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[10px] font-bold text-[#0A1F44]">{msg.senderName}</span>
                              <span className="text-[9px] text-slate-400">{msg.timestamp}</span>
                            </div>
                            <div className={`px-3 py-2 rounded-2xl text-xs max-w-xs leading-relaxed ${
                              isMe ? 'bg-[#2563EB] text-white rounded-tr-none shadow-sm' : 'bg-white border border-slate-150 text-[#0A1F44] rounded-tl-none shadow-sm'
                            }`}>
                              {msg.text}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={newMsg}
                      onChange={(e) => setNewMsg(e.target.value)}
                      placeholder="Ask about pickup spot, departure details..."
                      disabled={chatSending}
                      className="flex-1 px-4 py-2.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all text-slate-700 font-medium disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={chatSending || !newMsg.trim()}
                      className="bg-[#0A1F44] hover:bg-[#0d2a5c] text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow hover:shadow-md cursor-pointer disabled:opacity-50"
                    >
                      {chatSending ? '...' : 'Send'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-center">
              <div className="flex justify-center mb-3">
                <div className="relative">
                  <AvatarPlaceholder name={ride.driver?.name} />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#14B8A6] rounded-full flex items-center justify-center border-2 border-white">
                    <ShieldCheck className="w-3 h-3 text-white" />
                  </div>
                </div>
              </div>
              <h3 className="font-bold text-[#0A1F44] text-lg">{ride.driver?.name}</h3>
              <div className="flex justify-center gap-6 my-4 pt-4 border-t border-slate-100">
                <div>
                  <p className="text-xl font-extrabold text-[#0A1F44]">{ride.driver?.rating?.toFixed(1) || '0.0'}</p>
                  <p className="text-xs text-slate-500">Rating</p>
                </div>
              </div>
            </div>

            {ride.vehicleDescription && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Vehicle Details</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                    <Car className="w-5 h-5 text-[#2563EB]" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#0A1F44] text-sm">{ride.vehicleDescription}</p>
                  </div>
                </div>
              </div>
            )}

            {ride.notes && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Notes</p>
                <p className="text-sm text-slate-600">{ride.notes}</p>
              </div>
            )}

            {isDriver && (
              <div className="bg-[#0A1F44] rounded-2xl p-5 shadow-lg">
                <p className="text-white font-bold mb-4">Manage Ride</p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleCancelRide}
                    disabled={cancelLoading}
                    className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-all text-sm shadow disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    {cancelLoading ? 'Cancelling...' : 'Cancel Ride'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
