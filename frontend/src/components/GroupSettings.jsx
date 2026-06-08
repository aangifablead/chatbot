import React, { useState } from "react";
import API from "../api";
import Toast from "./Toast";

export default function GroupSettings({
  group,
  user,
  allUsers,
  onUpdateGroup,
  onDeleteGroup,
  onAddMember,
  onRemoveMember,
  onClose
}) {
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [toast, setToast] = useState(null);

  const isAdmin = (group.admin && group.admin._id === user._id) || (group.admin === user._id);

  // Show toast message
  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Change group avatar
  const changeGroupAvatar = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const res = await API.put(`/groups/${group._id}/avatar`, {
          avatar: reader.result
        });
        onUpdateGroup(res.data);
        showToast("Group avatar updated successfully", "success");
      } catch (err) {
        console.error("Avatar update failed", err);
        showToast("Failed to update group avatar", "error");
      }
    };
    reader.readAsDataURL(file);
  };

  // Add member
  const addMember = async (userId) => {
    try {
      const res = await API.put(`/groups/${group._id}/add-member`, {
        userId
      });
      onAddMember(res.data);
      setShowAddMemberModal(false);
      setSelectedMembers([]);
      showToast("Member added successfully", "success");
    } catch (err) {
      console.error("Add member failed", err);
      showToast("Failed to add member", "error");
    }
  };

  // Remove member
  const removeMember = async (userId) => {
    // Show confirmation modal instead of browser confirm
    setShowDeleteModal({
      type: 'removeMember',
      userId: userId,
      message: "Are you sure you want to remove this member?"
    });
  };

  // Confirm remove member
  const confirmRemoveMember = async (userId) => {
    try {
      const res = await API.put(`/groups/${group._id}/remove-member`, {
        userId
      });
      onRemoveMember(res.data);
      showToast("Member removed successfully", "success");
    } catch (err) {
      console.error("Remove member failed", err);
      showToast("Failed to remove member", "error");
    }
    setShowDeleteModal(false);
  };

  // Delete group
  const deleteGroup = async () => {
    // Show confirmation modal instead of browser confirm
    setShowDeleteModal({
      type: 'deleteGroup',
      message: "Are you sure you want to delete this group permanently? This action cannot be undone."
    });
  };

  // Confirm delete group
  const confirmDeleteGroup = async () => {
    try {
      await API.delete(`/groups/${group._id}`);
      onDeleteGroup(group._id);
      onClose();
      showToast("Group deleted successfully", "success");
    } catch (err) {
      console.error("Delete group failed", err);
      showToast("Failed to delete group", "error");
    }
    setShowDeleteModal(false);
  };

  // Handle delete confirmation
  const handleDeleteConfirm = () => {
    if (showDeleteModal.type === 'removeMember') {
      confirmRemoveMember(showDeleteModal.userId);
    } else if (showDeleteModal.type === 'deleteGroup') {
      confirmDeleteGroup();
    }
  };

  // Toggle member selection for adding
  const toggleMemberSelect = (id) => {
    setSelectedMembers(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-2xl h-[90vh] flex flex-col rounded-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gray-100 p-4 flex items-center justify-between border-b">
          <h2 className="text-xl font-bold">Group Info</h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Group Avatar */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              <img 
                src={group.avatar || "/group-avatar.png"} 
                alt="Group Avatar" 
                className="w-24 h-24 rounded-full object-cover"
                onError={(e) => {
                  e.target.src = "/group-avatar.png";
                }}
              />
              {isAdmin && (
                <label className="absolute bottom-0 right-0 bg-green-500 rounded-full p-1 cursor-pointer">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={changeGroupAvatar}
                  />
                </label>
              )}
            </div>
            <h3 className="text-xl font-semibold mt-2">{group.name}</h3>
          </div>

          {/* Members Section */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-semibold text-lg">Members ({group.members?.length || 0})</h4>
              {isAdmin && (
                <button 
                  onClick={() => setShowAddMemberModal(true)}
                  className="bg-green-500 text-white px-3 py-1 rounded text-sm flex items-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Add
                </button>
              )}
            </div>

            <div className="space-y-2">
              {group.members?.map((member) => {
                const isCurrentUser = member._id === user._id;
                const isAdminMember = member._id === group.admin || member._id === group.admin?._id;
                
                return (
                  <div key={member._id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                    <div className="flex items-center">
                      <img 
                        src={member.avatar || "/avatar.png"} 
                        alt={member.name} 
                        className="w-10 h-10 rounded-full object-cover mr-3"
                        onError={(e) => {
                          e.target.src = "/avatar.png";
                        }}
                      />
                      <div>
                        <div className="font-medium">{member.name}</div>
                        {isAdminMember && (
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">Admin</span>
                        )}
                      </div>
                    </div>
                    
                    {!isCurrentUser && isAdmin && (
                      <button 
                        onClick={() => removeMember(member._id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delete Group (only for admin) */}
          {isAdmin && (
            <div className="border-t pt-4">
              <button 
                onClick={deleteGroup}
                className="w-full py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center justify-center"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Delete Group
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddMemberModal && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md rounded-lg p-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Add Members</h3>
              <button 
                onClick={() => {
                  setShowAddMemberModal(false);
                  setSelectedMembers([]);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto mb-4">
              {allUsers
                .filter(u => u._id !== user._id && !group.members.some(m => m._id === u._id))
                .map(u => (
                  <label key={u._id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(u._id)}
                      onChange={() => toggleMemberSelect(u._id)}
                      className="rounded"
                    />
                    <img 
                      src={u.avatar || "/avatar.png"} 
                      alt={u.name} 
                      className="w-8 h-8 rounded-full object-cover"
                      onError={(e) => {
                        e.target.src = "/avatar.png";
                      }}
                    />
                    <span>{u.name}</span>
                  </label>
                ))}
              
              {allUsers.filter(u => u._id !== user._id && !group.members.some(m => m._id === u._id)).length === 0 && (
                <div className="text-center text-gray-500 py-4">No users available to add</div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button 
                onClick={() => {
                  setShowAddMemberModal(false);
                  setSelectedMembers([]);
                }}
                className="px-3 py-1 bg-gray-300 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  selectedMembers.forEach(addMember);
                }}
                disabled={selectedMembers.length === 0}
                className={`px-3 py-1 rounded text-white ${selectedMembers.length === 0 ? 'bg-gray-400' : 'bg-green-500 hover:bg-green-600'}`}
              >
                Add ({selectedMembers.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md rounded-lg p-6">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-2">Confirm Action</h3>
              <p className="mt-2 text-sm text-gray-500">
                {showDeleteModal.message}
              </p>
            </div>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                onClick={handleDeleteConfirm}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
}