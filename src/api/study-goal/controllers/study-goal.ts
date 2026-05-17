import { factories } from "@strapi/strapi";
import { generateStudyPlan } from "../services/ai";

export default factories.createCoreController(
  "api::study-goal.study-goal",
  ({ strapi }) => ({
    async create(ctx) {
      try {
        console.log("Create study-goal request received");

        //
        // Logged in user
        //
        const user = ctx.state.user;

        if (!user) {
          return ctx.unauthorized("Login required");
        }

        //
        // Request body
        //
        const body = ctx.request.body.data;

        if (!body) {
          return ctx.badRequest("Missing data");
        }

        console.log("Generating AI study plan for:", body.title);

        //
        // Generate AI content
        //
        const aiData = await generateStudyPlan(body);

        console.log("AI data generated successfully");

        //
        // Final payload
        //
        const finalPayload = {
          ...body,

          //
          // Owner relation
          //
          users_permissions_user: user.id,

          //
          // AI fields
          //
          milestones: aiData.milestones,

          studyPlan: aiData.studyPlan,

          resources: aiData.resources,

          aiGenerated: true,
        };

        //
        // Create document (draft)
        //
        const created = await strapi
          .documents("api::study-goal.study-goal")
          .create({
            data: finalPayload,
          });

        console.log("Draft created:", created.documentId);

        //
        // Publish document
        //
        await strapi.documents("api::study-goal.study-goal").publish({
          documentId: created.documentId,
        });

        console.log("Document published");

        //
        // Fetch published version
        //
        const published = await strapi
          .documents("api::study-goal.study-goal")
          .findOne({
            documentId: created.documentId,

            populate: "*",
          });

        return {
          data: published,
        };
      } catch (error) {
        console.error("CRITICAL ERROR:", error);

        return ctx.internalServerError(
          `AI generation failed: ${error.message || "Unknown error"}`,
        );
      }
    },

    //
    // User-specific goals
    //
    async find(ctx) {
      const user = ctx.state.user;

      if (!user) {
        return ctx.unauthorized();
      }

      const entries = await strapi
        .documents("api::study-goal.study-goal")
        .findMany({
          filters: {
            users_permissions_user: {
              id: {
                $eq: user.id,
              },
            },
          },

          status: "published",

          populate: "*",
        });

      return {
        data: entries,
      };
    },
  }),
);
