import type { Schema, Struct } from "@strapi/strapi";

export interface SharedFaq extends Struct.ComponentSchema {
  collectionName: "components_shared_faqs";
  info: {
    displayName: "Faq";
  };
  attributes: {
    answer: Schema.Attribute.Text;
    question: Schema.Attribute.String;
  };
}

export interface SharedFeature extends Struct.ComponentSchema {
  collectionName: "components_shared_features";
  info: {
    displayName: "Feature";
  };
  attributes: {
    description: Schema.Attribute.Text;
    icon: Schema.Attribute.String;
    title: Schema.Attribute.String;
  };
}

export interface SharedMilestone extends Struct.ComponentSchema {
  collectionName: "components_shared_milestones";
  info: {
    displayName: "Milestone";
  };
  attributes: {
    description: Schema.Attribute.Text;
    title: Schema.Attribute.String;
    year: Schema.Attribute.String;
  };
}

export interface SharedProcessStep extends Struct.ComponentSchema {
  collectionName: "components_shared_process_steps";
  info: {
    displayName: "Process Step";
  };
  attributes: {
    description: Schema.Attribute.Text;
    title: Schema.Attribute.String;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: "components_shared_seos";
  info: {
    displayName: "Seo";
  };
  attributes: {
    metaDescription: Schema.Attribute.Text;
    metaTitle: Schema.Attribute.String;
  };
}

export interface SharedStat extends Struct.ComponentSchema {
  collectionName: "components_shared_stats";
  info: {
    displayName: "Stat";
  };
  attributes: {
    label: Schema.Attribute.String;
    value: Schema.Attribute.String;
  };
}

export interface SharedTeamMember extends Struct.ComponentSchema {
  collectionName: "components_shared_team_members";
  info: {
    displayName: "Team Member";
  };
  attributes: {
    bio: Schema.Attribute.Text;
    funFact: Schema.Attribute.String;
    name: Schema.Attribute.String;
    role: Schema.Attribute.String;
  };
}

declare module "@strapi/strapi" {
  export namespace Public {
    export interface ComponentSchemas {
      "shared.faq": SharedFaq;
      "shared.feature": SharedFeature;
      "shared.milestone": SharedMilestone;
      "shared.process-step": SharedProcessStep;
      "shared.seo": SharedSeo;
      "shared.stat": SharedStat;
      "shared.team-member": SharedTeamMember;
    }
  }
}
