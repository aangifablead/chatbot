import React, { useState } from "react";
import API from "../api";

export default function GroupManager({
group,
user,
allUsers,
onUpdateGroup,
onDeleteGroup,
onAddMember,
onRemoveMember
}) {
const [isOpen, setIsOpen] = useState(false);
const isAdmin =
  (group.admin && group.admin._id === user._id) ||
  (group.admin === user._id);


// Toggle popover menu
const toggleMenu = () => setIsOpen(!isOpen);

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
  } catch (err) {
    console.error("Avatar update failed", err);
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
} catch (err) {
console.error("Add member failed", err);
}
};

// Remove member
const removeMember = async (userId) => {
try {
const res = await API.put(`/groups/${group._id}/remove-member`, {
userId
});
onRemoveMember(res.data);
} catch (err) {
console.error("Remove member failed", err);
}
};

// Delete group
const deleteGroup = async () => {
if (!window.confirm("Delete this group permanently?")) return;


try {
  await API.delete(`/groups/${group._id}`);
  onDeleteGroup(group._id);
} catch (err) {
  console.error("Delete group failed", err);
}

};

return ( <div className="relative">
{/* Menu Button */} <button onClick={toggleMenu} className="text-gray-600 hover:text-black">
⋮ </button>

  {/* Popover Menu */}
  {isOpen && (
    <div className="absolute right-0 top-6 bg-white border rounded shadow-md p-3 z-10 w-48 text-sm">

      {isAdmin ? (
        <>
          {/* Change Avatar */}
          <label className="block px-2 py-1 hover:bg-gray-100 cursor-pointer">
            Change Avatar
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={changeGroupAvatar}
            />
          </label>

          {/* Members */}
          <div className="mt-2 font-semibold text-gray-700">Members</div>
          {group.members?.map((m) => (
            <div key={m._id} className="flex justify-between items-center py-1">
              <span>{m.name}</span>
              {m._id !== user._id && (
                <button
                  className="text-red-500 text-xs px-1 hover:underline"
                  onClick={() => removeMember(m._id)}
                >
                  Remove
                </button>
              )}
            </div>
          ))}

          {/* Add Member */}
          <div className="mt-2 font-semibold text-gray-700">Add Member</div>
          {allUsers
            .filter((u) => !group.members.some((m) => m._id === u._id))
            .map((u) => (
              <div
                key={u._id}
                className="px-2 py-1 hover:bg-gray-100 cursor-pointer"
                onClick={() => addMember(u._id)}
              >
                {u.name}
              </div>
            ))}

          {/* Delete Group */}
          <button
            className="w-full mt-3 bg-red-500 text-white py-1 rounded hover:bg-red-600"
            onClick={deleteGroup}
          >
            Delete Group
          </button>
        </>
      ) : (
        <div className="text-gray-500 text-center">
          Only admin can manage this group
        </div>
      )}
    </div>
  )}
</div>

);
}
