// Hierarchical role-based ACL tree and permission helpers for Al-Ehsan.
// Pure ESM with zero external dependencies.

export const ACL_ROOT_ID = 'AlEhsan::all';

export const ACL_TREE = Object.freeze([
  Object.freeze({
    id: 'AlEhsan::dashboard',
    label: 'Admin Dashboard & Overview',
    labelUr: 'ایڈمن ڈیش بورڈ',
    description: 'Access the Al-Ehsan admin panel and platform overview metrics.',
    children: Object.freeze([])
  }),
  Object.freeze({
    id: 'AlEhsan::users',
    label: 'Users & Profiles',
    labelUr: 'صارفین و پروفائلز',
    description: 'Manage registered members, profiles, verified selfies, and account status.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::users_view',
        label: 'View Users & Profiles',
        labelUr: 'صارفین و پروفائلز دیکھیں',
        description: 'View user directory, addresses, and verified profile photos.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::users_gov_id_view',
        label: 'View & Review Government IDs',
        labelUr: 'حکومتی شناختی کارڈ دیکھیں و تصدیق کریں',
        description: 'View uploaded Government ID documents and mark them verified or rejected.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::users_edit',
        label: 'Edit User Profiles',
        labelUr: 'صارف پروفائلز ترمیم کریں',
        description: 'Edit member profile details and verification metadata.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::users_suspend',
        label: 'Suspend / Unsuspend Users',
        labelUr: 'صارفین معطل / بحال کریں',
        description: 'Suspend accounts with a reason or restore suspended users.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::users_delete',
        label: 'Delete Users',
        labelUr: 'صارفین حذف کریں',
        description: 'Permanently delete user accounts and associated records.',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::announcements',
    label: 'Announcements',
    labelUr: 'اعلانات',
    description: 'Manage official Khanqah, Majlis, and Safar announcements.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::announcements_view',
        label: 'View Announcements',
        labelUr: 'اعلانات دیکھیں',
        description: 'View active and archived official announcements.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::announcements_create',
        label: 'Create & Edit Announcements',
        labelUr: 'اعلانات شائع کریں',
        description: 'Publish, pin, and update official announcements.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::announcements_delete',
        label: 'Delete Announcements',
        labelUr: 'اعلانات حذف کریں',
        description: 'Remove or expire published announcements.',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::hundi',
    label: 'Digital Hundi & Receipts',
    labelUr: 'ڈیجیٹل ہنڈی و رسیدیں',
    description: 'Manage digital contributions, payment verification, and receipts.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::hundi_view',
        label: 'View Hundi Ledger & Receipts',
        labelUr: 'ہنڈی کھاتہ و رسیدیں دیکھیں',
        description: 'Inspect digital contribution ledger and individual receipts.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::hundi_verify',
        label: 'Verify Payments & Resend Receipts',
        labelUr: 'ادائیگی تصدیق و رسید ارسال',
        description: 'Mark contributions as verified and resend receipt emails.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::hundi_export',
        label: 'Export Financial Reports',
        labelUr: 'مالیاتی رپورٹس برآمد کریں',
        description: 'Export contribution ledgers and financial summaries.',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::bayanaat',
    label: 'Bayanaat & Media',
    labelUr: 'بیانات و میڈیا',
    description: 'Manage Bayanaat feeds, audio/video listings, and media notices.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::bayanaat_manage',
        label: 'Manage Bayanaat & Media',
        labelUr: 'بیانات و میڈیا منتظم',
        description: 'Curate, update, and manage Bayanaat media listings.',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::sulooq',
    label: 'Mashaikh & Sulooq Guidance',
    labelUr: 'مشائخ و سلوک',
    description: 'Access Mashaikh restricted litanies and Sulooq guidance tools.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::sulooq_mashaikh',
        label: 'Mashaikh Restricted Litanies',
        labelUr: 'مشائخ کے مخصوص اوراد',
        description: 'Access Mashaikh-restricted Awrad, Shajrah, and Sulooq sections.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::sulooq_qa',
        label: 'Sulooq Q&A & Guidance',
        labelUr: 'سلوک سوالات و رہنمائی',
        description: 'Manage and respond to seeker Sulooq guidance questions.',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::mulaakhat',
    label: 'Mulaakhat Sessions & Queue',
    labelUr: 'ملاقات سیشن اور قطار',
    description: 'Manage Mulaakhat sessions, live token queues, and SPOC attendee desk.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::mulaakhat_session_control',
        label: 'Control Mulaakhat Sessions',
        labelUr: 'ملاقات سیشن کنٹرول',
        description: 'Create, open, pause, close Mulaakhat sessions, and toggle queue requests.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::mulaakhat_queue_manage',
        label: 'Manage Mulaakhat Queue',
        labelUr: 'ملاقات قطار انتظام',
        description: 'Call tokens, update attendee queue status, and record Rabta logs.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::mulaakhat_spoc_view',
        label: 'SPOC Queue & Basic Profile View',
        labelUr: 'ایس پی او سی قطار و بنیادی معلومات',
        description: 'Read-only Mulaakhat queue view with safe basic Saalik info (Sabaq levels and Female restricted PII hidden).',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::directory_manage',
    label: 'Manage Khulafa & Majalis Directory',
    labelUr: 'خلفاء و مجالس ڈائریکٹری انتظام',
    description: 'Create, edit, and maintain official Khulafa and Majalis directories.',
    children: Object.freeze([])
  }),
  Object.freeze({
    id: 'AlEhsan::khidmat_manage',
    label: 'Manage Khidmat Volunteers',
    labelUr: 'خدمت رضاکار انتظام',
    description: 'Review, approve, and coordinate Khidmat volunteer registrations.',
    children: Object.freeze([])
  }),
  Object.freeze({
    id: 'AlEhsan::services_manage',
    label: 'Manage Khanqah Services',
    labelUr: 'خانقاہ خدمات انتظام',
    description: 'Configure and manage Khanqah service schedules and member service requests.',
    children: Object.freeze([])
  }),
  Object.freeze({
    id: 'AlEhsan::books_manage',
    label: 'Manage Hazrath DB Books & Popular List',
    labelUr: 'کتبِ حضرت اور مقبول کتب انتظام',
    description: 'Publish books of Hazrath Peer Zulfiqar DB, add new titles, and control Most Popular ranking.',
    children: Object.freeze([])
  }),
  Object.freeze({
    id: 'AlEhsan::messages_send',
    label: 'Send Member Messages & Broadcasts',
    labelUr: 'پیغامات و نشریات ارسال',
    description: 'Send direct or broadcast messages to Al-Ehsan members.',
    children: Object.freeze([])
  }),
  Object.freeze({
    id: 'AlEhsan::rbac',
    label: 'System > Permissions (Roles)',
    labelUr: 'سسٹم > اجازتیں (رولز)',
    description: 'Configure hierarchical roles, user assignments, and security audit logs.',
    children: Object.freeze([
      Object.freeze({
        id: 'AlEhsan::rbac_roles_view',
        label: 'View Roles & Permissions',
        labelUr: 'رولز و اجازتیں دیکھیں',
        description: 'Inspect configured roles and their ACL resource trees.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::rbac_roles_manage',
        label: 'Create, Edit & Delete Roles',
        labelUr: 'رولز بنائیں، ترمیم و حذف کریں',
        description: 'Create custom roles, edit ACL trees, and delete non-system roles.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::rbac_users_assign',
        label: 'Assign Roles to Users',
        labelUr: 'صارفین کو رولز تفویض کریں',
        description: 'Assign or revoke roles for users below your authority level.',
        children: Object.freeze([])
      }),
      Object.freeze({
        id: 'AlEhsan::rbac_audit_view',
        label: 'View Security Audit Logs',
        labelUr: 'سیکیورٹی آڈٹ لاگز دیکھیں',
        description: 'Review immutable authentication, profile, and RBAC audit logs.',
        children: Object.freeze([])
      })
    ])
  }),
  Object.freeze({
    id: 'AlEhsan::settings',
    label: 'System Configuration',
    labelUr: 'سسٹم ترتیبات',
    description: 'Configure global Al-Ehsan platform settings and administrative options.',
    children: Object.freeze([])
  })
]);

const allIds = new Set([ACL_ROOT_ID]);
const leafIds = new Set();
const descendantsMap = new Map();
const leafDescendantsMap = new Map();

function indexNodes(nodes) {
  const collected = [];
  const collectedLeaves = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    allIds.add(node.id);
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    if (hasChildren) {
      const sub = indexNodes(node.children);
      const nodeAll = [node.id, ...sub.all];
      descendantsMap.set(node.id, nodeAll);
      leafDescendantsMap.set(node.id, sub.leaves);
      collected.push(...nodeAll);
      collectedLeaves.push(...sub.leaves);
    } else {
      leafIds.add(node.id);
      descendantsMap.set(node.id, [node.id]);
      leafDescendantsMap.set(node.id, [node.id]);
      collected.push(node.id);
      collectedLeaves.push(node.id);
    }
  }
  return { all: collected, leaves: collectedLeaves };
}

const rootIndexed = indexNodes(ACL_TREE);
descendantsMap.set(ACL_ROOT_ID, [ACL_ROOT_ID, ...rootIndexed.all]);
leafDescendantsMap.set(ACL_ROOT_ID, rootIndexed.leaves);

export const ALL_RESOURCE_IDS = allIds;
export const ALL_LEAF_RESOURCE_IDS = leafIds;

function extractPermissionSet(ctx) {
  if (!ctx || typeof ctx !== 'object') return new Set();
  if (ctx.permissionSet instanceof Set) return ctx.permissionSet;
  if (ctx.rbac && ctx.rbac.permissionSet instanceof Set) return ctx.rbac.permissionSet;
  const raw = Array.isArray(ctx.permissions)
    ? ctx.permissions
    : (ctx.rbac && Array.isArray(ctx.rbac.permissions) ? ctx.rbac.permissions : []);
  return new Set(raw);
}

function extractPrivilegeInfo(ctx) {
  if (!ctx || typeof ctx !== 'object') {
    return { isSuperAdmin: false, maxPriority: 0, permissionSet: new Set() };
  }
  const rbac = ctx.rbac && typeof ctx.rbac === 'object' ? ctx.rbac : ctx;
  const permissionSet = extractPermissionSet(ctx);
  const isSuperAdmin = Boolean(
    ctx.isSuperAdmin === true ||
    rbac.isSuperAdmin === true ||
    permissionSet.has(ACL_ROOT_ID)
  );
  let maxPriority = Number(rbac.maxPriority);
  if (!Number.isFinite(maxPriority)) {
    maxPriority = Number(ctx.maxPriority);
  }
  if (!Number.isFinite(maxPriority)) {
    maxPriority = 0;
    const roles = Array.isArray(rbac.roles) ? rbac.roles : (Array.isArray(ctx.roles) ? ctx.roles : []);
    for (let i = 0; i < roles.length; i++) {
      const p = Number(roles[i] && roles[i].priority);
      if (Number.isFinite(p) && p > maxPriority) maxPriority = p;
    }
  }
  return { isSuperAdmin, maxPriority, permissionSet };
}

export function expandPermissions(resourceAccess, rawResourceIds) {
  if (resourceAccess === 'all') {
    return new Set(ALL_RESOURCE_IDS);
  }
  const out = new Set();
  if (!rawResourceIds) return out;

  const list = Array.isArray(rawResourceIds)
    ? rawResourceIds
    : (rawResourceIds instanceof Set ? Array.from(rawResourceIds) : []);

  for (let i = 0; i < list.length; i++) {
    const id = list[i];
    if (typeof id !== 'string') continue;
    if (id === ACL_ROOT_ID) {
      // Custom roles must never implicitly expand to AlEhsan::all
      continue;
    }
    if (!ALL_RESOURCE_IDS.has(id)) continue;
    const desc = descendantsMap.get(id);
    if (desc) {
      for (let j = 0; j < desc.length; j++) {
        out.add(desc[j]);
      }
    } else {
      out.add(id);
    }
  }
  return out;
}

export function hasPermission(authCtx, resourceId) {
  if (!authCtx || typeof authCtx !== 'object') return false;
  if (typeof resourceId !== 'string' || !resourceId) return false;
  if (authCtx.authenticated === false) return false;
  if (authCtx.status === 'suspended' || (authCtx.user && authCtx.user.status === 'suspended')) {
    return false;
  }
  const info = extractPrivilegeInfo(authCtx);
  if (info.isSuperAdmin) return true;
  return info.permissionSet.has(ACL_ROOT_ID) || info.permissionSet.has(resourceId);
}

export function canActorManageTarget(actorCtx, targetCtx) {
  if (!actorCtx || typeof actorCtx !== 'object') return false;
  const actor = extractPrivilegeInfo(actorCtx);
  if (actor.isSuperAdmin) return true;
  if (!targetCtx || typeof targetCtx !== 'object') return false;
  const target = extractPrivilegeInfo(targetCtx);
  if (target.isSuperAdmin) return false;
  return actor.maxPriority > target.maxPriority;
}

export function canActorGrantResources(actorCtx, resourceAccess, resourceIds) {
  if (!actorCtx || typeof actorCtx !== 'object') return false;
  const actor = extractPrivilegeInfo(actorCtx);
  const access = resourceAccess === 'all' ? 'all' : 'custom';
  const list = Array.isArray(resourceIds)
    ? resourceIds
    : (resourceIds instanceof Set ? Array.from(resourceIds) : []);

  if (actor.isSuperAdmin) {
    if (access === 'all') return true;
    for (let i = 0; i < list.length; i++) {
      const id = list[i];
      if (typeof id !== 'string' || !ALL_RESOURCE_IDS.has(id)) return false;
    }
    return true;
  }

  if (access === 'all') return false;

  for (let i = 0; i < list.length; i++) {
    const id = list[i];
    if (typeof id !== 'string' || id === ACL_ROOT_ID || !ALL_RESOURCE_IDS.has(id)) {
      return false;
    }
  }

  const expanded = expandPermissions('custom', list);
  for (const id of expanded) {
    if (id === ACL_ROOT_ID) return false;
    if (ALL_LEAF_RESOURCE_IDS.has(id)) {
      if (!actor.permissionSet.has(id)) return false;
    } else if (!actor.permissionSet.has(id)) {
      const leaves = leafDescendantsMap.get(id) || [];
      for (let i = 0; i < leaves.length; i++) {
        if (!actor.permissionSet.has(leaves[i])) return false;
      }
    }
  }
  return true;
}
