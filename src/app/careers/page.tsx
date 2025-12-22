'use client';

import Link from 'next/link';

export default function CareersPage() {
  const jobOpenings = [
    {
      title: 'Senior Frontend Developer',
      department: 'Engineering',
      location: 'Remote / On-site',
      type: 'Full-time',
      description: 'Build and maintain our Next.js frontend application with modern React patterns.',
    },
    {
      title: 'Backend Developer (Node.js)',
      department: 'Engineering',
      location: 'Remote / On-site',
      type: 'Full-time',
      description: 'Develop scalable NestJS APIs and work with MongoDB to power our service platform.',
    },
    {
      title: 'Customer Success Manager',
      department: 'Operations',
      location: 'On-site',
      type: 'Full-time',
      description: 'Ensure customer satisfaction and manage relationships with service providers.',
    },
    {
      title: 'Marketing Specialist',
      department: 'Marketing',
      location: 'Remote / On-site',
      type: 'Full-time',
      description: 'Drive user acquisition and brand awareness through digital marketing campaigns.',
    },
  ];

  return (
    <main className="w-full min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6">
              Join Our <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Team</span>
            </h1>
            <p className="text-gray-300 text-lg md:text-xl leading-relaxed">
              Build the future of home services with us. We're looking for talented individuals to join our growing team.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Why Join Us */}
        <section className="mb-20">
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-12 text-center">Why Join ServiceHub?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: 'Competitive Benefits',
                description: 'Health insurance, flexible PTO, remote work options, and competitive salaries.',
                icon: '',
                color: 'from-green-400 to-emerald-500',
              },
              {
                title: 'Growth Opportunities',
                description: 'Work on cutting-edge technology and grow your career with mentorship and training.',
                icon: '📈',
                color: 'from-blue-400 to-cyan-500',
              },
              {
                title: 'Impactful Work',
                description: 'Make a real difference by connecting people with quality home service providers.',
                icon: '🌟',
                color: 'from-purple-400 to-pink-500',
              },
            ].map((benefit, index) => (
              <div key={index} className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className={`w-16 h-16 bg-gradient-to-br ${benefit.color} rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-lg`}>
                  {benefit.icon}
                </div>
                <h3 className="text-2xl font-black text-gray-900 mb-4">{benefit.title}</h3>
                <p className="text-gray-600 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Job Openings */}
        <section>
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-12 text-center">Open Positions</h2>
          <div className="space-y-6">
            {jobOpenings.map((job, index) => (
              <div key={index} className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-2xl transition-all duration-300">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-2xl font-black text-gray-900 mb-2">{job.title}</h3>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <span className="bg-gray-100 px-3 py-1 rounded-xl font-semibold text-gray-700">{job.department}</span>
                      <span className="bg-gray-100 px-3 py-1 rounded-xl font-semibold text-gray-700">{job.location}</span>
                      <span className="bg-gray-100 px-3 py-1 rounded-xl font-semibold text-gray-700">{job.type}</span>
                    </div>
                  </div>
                  <button className="px-6 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all">
                    Apply Now
                  </button>
                </div>
                <p className="text-gray-600 leading-relaxed">{job.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="mt-20 text-center">
          <div className="bg-gradient-to-br from-gray-900 to-black text-white rounded-3xl p-8 md:p-12 shadow-2xl">
            <h2 className="text-3xl md:text-4xl font-black mb-4">Don't See a Role That Fits?</h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              We're always looking for talented individuals. Send us your resume and we'll keep you in mind for future opportunities.
            </p>
            <Link
              href="/contact"
              className="inline-block px-8 py-4 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-black rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
            >
              Get in Touch
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

