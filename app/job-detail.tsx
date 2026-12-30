import {
  ArrowDown,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
} from "lucide-react";
import { displayDate, Row, workType } from "../lib/data";
import { PublicForm } from "./ui";
import { cloud } from "../lib/store";
import "./job.css";

export function JobDetail({ job, company }: { job: Row; company: string }) {
  return (
    <>
      <section className="jobIntro" aria-labelledby="vacancy-title">
        <div>
          <p>{company}</p>
          <h1 id="vacancy-title">{job.title}</h1>
          <div className="jobFacts">
            <span>
              <MapPin />
              {job.location}
            </span>
            <span>
              <BriefcaseBusiness />
              {workType(job.type)}
            </span>
            {job.hours && (
              <span>
                <Clock3 />
                {job.hours}
              </span>
            )}
          </div>
          <div className="jobAction">
            <a href="#form" className="btn">
              Lamar sekarang <ArrowDown />
            </a>
            <span>
              <CalendarDays />
              <span>
                Batas lamaran{" "}
                <time dateTime={job.deadline}>{displayDate(job.deadline)}</time>
              </span>
            </span>
          </div>
        </div>
        <img
          src="/etalase-aksesori.webp"
          alt="Area pelayanan di gerai Era Cellular"
        />
      </section>
      <div className="jobColumns">
        <div className="jobDescription">
          {Object.entries({
            description: "Tentang posisi ini",
            tasks: "Tanggung jawab",
            requirements: "Kualifikasi",
            benefits: "Fasilitas dan tunjangan",
            steps: "Tahapan seleksi",
          }).map(([key, title]) => {
            const content = job[key]?.trim();
            if (!content) return null;
            const lines = content
              .split(/\r?\n/)
              .filter((line: string) => line.trim());
            return (
              <section key={key}>
                <h2>{title}</h2>
                {key !== "description" && lines.length > 1 ? (
                  <ul>
                    {lines.map((line: string, index: number) => (
                      <li key={index}>
                        <Check size={17} aria-hidden />
                        {line.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "")}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="whitespace-pre-line">{content}</p>
                )}
              </section>
            );
          })}
        </div>
        <PublicForm kind="apply" job={job} directUpload={!!cloud} />
      </div>
    </>
  );
}
