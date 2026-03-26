import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { createPartnerPost, listPartnerPosts } from "@/lib/services/partners";
import { createPartnerPostSchema, partnerListQuerySchema } from "@/lib/validators/partners";

// 获取搭子需求列表。
export async function GET(request: Request) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    const { searchParams } = new URL(request.url);
    const query = partnerListQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const data = await listPartnerPosts({
      page: query.page,
      pageSize: query.pageSize,
      typeCode: query.type,
      mine: query.mine,
      applied: query.applied,
      userId: currentUser?.id,
    });

    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 创建搭子需求。
export async function POST(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = createPartnerPostSchema.parse(await request.json());

    const data = await createPartnerPost(user.id, {
      typeCode: body.typeCode,
      title: body.title,
      content: body.content,
      meetingPoint: body.meetingPoint,
      scheduleText: body.scheduleText,
      contactNote: body.contactNote,
      maxMembers: body.maxMembers,
    });

    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
